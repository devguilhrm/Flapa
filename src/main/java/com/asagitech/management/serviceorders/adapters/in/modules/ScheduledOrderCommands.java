package com.asagitech.management.serviceorders.adapters.in.modules;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.serviceorders.api.ScheduledOrders;
import com.asagitech.management.serviceorders.application.OrderService;
import com.asagitech.management.serviceorders.application.RevisionService;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("!base")
public class ScheduledOrderCommands implements ScheduledOrders {
  private final OrderService orders;
  private final RevisionService revisions;

  public ScheduledOrderCommands(OrderService orders, RevisionService revisions) {
    this.orders = orders;
    this.revisions = revisions;
  }

  @Override
  public boolean isCancelled(String subject, UUID orderId) {
    return orders.get(subject, orderId).status()
        == com.asagitech.management.serviceorders.domain.ServiceOrder.Status.CANCELLED;
  }

  @Override
  public Execution start(String subject, UUID equipment, UUID front, UUID checklist) {
    var order = orders.create(subject, UUID.randomUUID(), equipment);
    if (!order.workFrontId().equals(front))
      throw new BusinessException(
          BusinessException.Kind.CONFLICT,
          "SCHEDULE_FRONT_CHANGED",
          "O equipamento mudou de frente. Solicite reprogramação.");
    var revision = revisions.create(subject, order.id(), UUID.randomUUID(), checklist);
    orders.start(subject, order.id(), order.version());
    return new Execution(order.id(), revision.id());
  }
}
