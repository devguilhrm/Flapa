package com.asagitech.management.serviceorders.adapters.in.operations;

import com.asagitech.management.platform.api.BusinessException;
import com.asagitech.management.serviceorders.api.OrderOperationExecutor;
import com.asagitech.management.serviceorders.application.*;
import java.util.*;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@Profile("!base")
public class OrderOperationAdapter implements OrderOperationExecutor {
  public record Open(UUID id, UUID equipmentId) {}

  public record Cancel(UUID id, long expectedVersion, String reason) {}

  public record Answers(UUID id, long expectedVersion, List<RevisionDetails.Response> responses) {}

  public record CreateRevision(UUID id, UUID orderId, UUID checklistVersionId) {}

  public record Rectify(UUID id, UUID sourceId, String reason) {}

  public record Seal(UUID id, long expectedVersion, List<CompletionRepository.Finding> findings) {}

  public record Confirm(UUID id, String hash, String intention) {}

  private final CompletionService completion;
  private final OrderService orders;
  private final RevisionService revisions;
  private final ObjectMapper json;

  public OrderOperationAdapter(
      OrderService orders,
      RevisionService revisions,
      CompletionService completion,
      ObjectMapper json) {
    this.completion = completion;
    this.orders = orders;
    this.revisions = revisions;
    this.json = json;
  }

  @Override
  public String execute(String subject, String type, String payload) {
    Object result =
        switch (type) {
          case "OPEN_ORDER" -> {
            var command = json.readValue(payload, Open.class);
            if (command.id() == null || command.equipmentId() == null)
              throw new IllegalArgumentException("Identificadores obrigatórios.");
            yield orders.create(subject, command.id(), command.equipmentId());
          }
          case "CANCEL_ORDER" -> {
            var command = json.readValue(payload, Cancel.class);
            yield orders.cancel(subject, command.id(), command.expectedVersion(), command.reason());
          }
          case "SAVE_ANSWERS" -> {
            var command = json.readValue(payload, Answers.class);
            if (command.responses() == null
                || command.responses().isEmpty()
                || command.responses().size() > 500
                || command.responses().stream().anyMatch(Objects::isNull))
              throw new IllegalArgumentException("Lote inválido.");
            yield revisions.save(
                subject, command.id(), command.expectedVersion(), command.responses());
          }
          case "CREATE_REVISION" -> {
            var command = json.readValue(payload, CreateRevision.class);
            if (command.id() == null
                || command.orderId() == null
                || command.checklistVersionId() == null)
              throw new IllegalArgumentException("Identificadores obrigatórios.");
            yield revisions.create(
                subject, command.orderId(), command.id(), command.checklistVersionId());
          }
          case "RECTIFY_REVISION" -> {
            var command = json.readValue(payload, Rectify.class);
            if (command.id() == null || command.sourceId() == null)
              throw new IllegalArgumentException("Identificadores obrigatórios.");
            yield revisions.rectify(subject, command.sourceId(), command.id(), command.reason());
          }
          case "SEAL_REVISION" -> {
            var command = json.readValue(payload, Seal.class);
            if (command.findings() == null || command.findings().size() > 500)
              throw new IllegalArgumentException("Classificações inválidas.");
            yield completion.seal(
                subject, command.id(), command.expectedVersion(), command.findings());
          }
          case "CONFIRM_REVISION" -> {
            var command = json.readValue(payload, Confirm.class);
            yield completion.confirm(subject, command.id(), command.hash(), command.intention());
          }
          default ->
              throw new BusinessException(
                  BusinessException.Kind.INVALID,
                  "UNKNOWN_OPERATION",
                  "Tipo de operação não suportado.");
        };
    return json.writeValueAsString(result);
  }

  @Override
  public Optional<Origin> origin(String subject, String type, String payload) {
    try {
      var content = json.readTree(payload);
      UUID revisionId = null;
      UUID orderId;
      if (type.equals("OPEN_ORDER") || type.equals("CANCEL_ORDER"))
        orderId = UUID.fromString(content.get("id").asText());
      else if (type.equals("CREATE_REVISION"))
        orderId = UUID.fromString(content.get("orderId").asText());
      else {
        revisionId = UUID.fromString(
            content.get(type.equals("RECTIFY_REVISION") ? "sourceId" : "id").asText());
        orderId = revisions.get(subject, revisionId).orderId();
      }
      var order = orders.get(subject, orderId);
      return Optional.of(new Origin(orderId, revisionId, order.workFrontId()));
    } catch (BusinessException error) {
      if (error.kind() == BusinessException.Kind.NOT_FOUND) return Optional.empty();
      throw error;
    }
  }

  @Override
  public void authorizeReplay(String subject, String type, String payload) {
    if (type.equals("OPEN_ORDER")) orders.get(subject, json.readValue(payload, Open.class).id());
    else if (type.equals("CANCEL_ORDER"))
      orders.get(subject, json.readValue(payload, Cancel.class).id());
    else revisions.get(subject, UUID.fromString(json.readTree(payload).get("id").asText()));
  }
}
