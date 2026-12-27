package com.asagitech.management.serviceorders.application;

import static com.asagitech.management.platform.api.BusinessException.Kind.*;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.platform.api.TransactionRunner;
import com.asagitech.management.serviceorders.domain.ServiceOrder;
import java.time.Clock;
import java.util.List;
import java.util.UUID;

public class OrderService {

  private final OrderRepository orders;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  private final Clock clock;
  private final com.asagitech.management.platform.api.EventOutbox outbox;
  private final com.asagitech.management.nonconformities.api.InspectionOutcome outcomes;

  public OrderService(
      OrderRepository orders, AccessPolicy access, TransactionRunner transactions, Clock clock,
      com.asagitech.management.platform.api.EventOutbox outbox,com.asagitech.management.nonconformities.api.InspectionOutcome outcomes) {
    this.orders = orders;
    this.access = access;
    this.transactions = transactions;
    this.clock = clock;
    this.outbox = outbox;this.outcomes = outcomes;
  }

  public OrderDetails create(String subject, UUID id, UUID equipmentId) {
    return transactions.execute(() -> {
      UUID actor = access.actor(subject);
      // Serializa abertura, mudança de lotação e reenvios do mesmo equipamento.
      UUID front = orders.lockEquipmentWorkFront(equipmentId);
      access.requireWorkFront(actor, front);
      var existing = orders.find(id);
      if (existing.isPresent()) {
        OrderDetails order = existing.get();
        access.requireWorkFront(actor, order.workFrontId());
        if (!order.equipmentId().equals(equipmentId) || !order.createdBy().equals(actor)) {
          throw new BusinessException(
              CONFLICT, "IDEMPOTENCY_CONFLICT", "Identificador já usado por outra operação.");
        }
        return order;
      }
      var order =
          new OrderDetails(
              id,
              equipmentId,
              front,
              actor,
              clock.instant(),
              ServiceOrder.Status.OPEN,
              1,
              null,
              null);
      orders.insert(order);
      recordEvent(id, actor, 1, "ServiceOrderOpened", order.openedAt());
      return order;
    });
  }

  public OrderDetails get(String subject, UUID id) {
    UUID actor = access.actor(subject);
    OrderDetails order =
        orders
            .find(id)
            .orElseThrow(() ->
                new BusinessException(
                    NOT_FOUND, "ORDER_NOT_FOUND", "Ordem de serviço não encontrada."));
    access.requireWorkFront(actor, order.workFrontId());
    access.requireOwnership(
        actor, order.responsibleId() == null ? order.createdBy() : order.responsibleId());
    return order;
  }

  public java.util.Map<String, Object> history(String subject, UUID id) {
    get(subject, id);
    return orders.history(id);
  }

  public OrderPage search(
      String subject,
      UUID front,
      UUID equipmentId,
      ServiceOrder.Status status,
      java.time.Instant from,
      java.time.Instant to,
      String query,
      String sort,
      int limit,
      int offset) {
    UUID actor = access.actor(subject);
    access.requireWorkFront(actor, front);
    if (limit < 1
        || limit > 100
        || offset < 0
        || (query != null && query.length() > 255)
        || !List.of("oldest", "latest").contains(sort)
        || (from != null && to != null && !from.isBefore(to)))
      throw new BusinessException(
          INVALID, "INVALID_QUERY", "Verifique os filtros e a pagina\u00e7\u00e3o.");
    return orders.search(
        front, equipmentId, status, from, to, access.manages(actor) ? null : actor,
        query == null ? "" : query.strip(), "latest".equals(sort), limit, offset);
  }

  public OrderDetails cancel(String subject, UUID id, long expectedVersion, String reason) {
    return transactions.execute(() -> {
      access.requireManager(access.actor(subject));
      OrderDetails saved = get(subject, id);
      var order = saved.toDomain();
      order.cancel(expectedVersion, reason, clock.instant());
      if (!orders.cancel(order, expectedVersion)) {
        throw new BusinessException(
            CONFLICT, "VERSION_CONFLICT", "A ordem foi alterada por outro usuário.");
      }
      recordEvent(
          id,
          access.actor(subject),
          expectedVersion + 1,
          "ServiceOrderCancelled",
          order.cancelledAt());
      return get(subject, id);
    });
  }

  public OrderDetails start(String subject, UUID id, long version) {
    return execute(subject, id, version, false);
  }

  public OrderDetails complete(String subject, UUID id, long version) {
    return execute(subject, id, version, true);
  }

  private OrderDetails execute(String subject, UUID id, long version, boolean completing) {
    return transactions.execute(() -> {
      var saved = orders.lock(id);
      UUID actor = access.actor(subject);
      access.requireWorkFront(actor, saved.workFrontId());
      access.requireOwnership(
          actor, saved.responsibleId() == null ? saved.createdBy() : saved.responsibleId());
      var target = completing ? ServiceOrder.Status.COMPLETED : ServiceOrder.Status.IN_PROGRESS;
      if (saved.status() == target
          && saved.version() == version + 1
          && actor.equals(saved.responsibleId())) return saved;
      var order = saved.toDomain();
      if (completing)
        order.complete(version, actor, clock.instant(), orders.confirmedLatestRevision(id, actor));
      else order.start(version, actor, clock.instant());
      orders.saveExecution(order, version);
      recordEvent(
          id,
          actor,
          order.version(),
          completing ? "ServiceOrderCompleted" : "ServiceOrderStarted",
          clock.instant());
      return get(subject, id);
    });
  }
  private void recordEvent(UUID id,UUID actor,long version,String type,java.time.Instant occurredAt) {
    orders.recordEvent(id,actor,version,type,occurredAt);
    var order=orders.find(id).orElseThrow();
    var facts=new java.util.LinkedHashMap<String,Object>();
    facts.put("orderId",id);facts.put("workFrontId",order.workFrontId());
    var recipients=new java.util.LinkedHashSet<UUID>();
    if(type.equals("ServiceOrderCompleted")) {
      recipients.addAll(access.managersOf(order.workFrontId()));
      var outcome=outcomes.forOrder(id);facts.put("severity",outcome.severity());
      if(outcome.nonconformityId()!=null)facts.put("nonconformityId",outcome.nonconformityId());
      facts.put("revisionId",order.context().revisionId());
      facts.put("reason",outcome.nonconformityId()==null?"Inspeção concluída sem NC.":"Inspeção concluída com NC; consulte o tratamento.");
    } else if(type.equals("ServiceOrderStarted"))recipients.addAll(access.managersOf(order.workFrontId()));
    else if(type.equals("ServiceOrderOpened"))recipients.add(actor);
    else if(type.equals("ServiceOrderCancelled")&&order.responsibleId()!=null)recipients.add(order.responsibleId());
    facts.put("recipientIds",recipients);
    outbox.append(id,version,actor,type,facts);
  }

}
