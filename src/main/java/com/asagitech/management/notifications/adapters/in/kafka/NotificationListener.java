package com.asagitech.management.notifications.adapters.in.kafka;

import com.asagitech.management.notifications.application.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@ConditionalOnProperty(name = "app.notifications.enabled", havingValue = "true")
public class NotificationListener {
  private final NotificationInbox inbox;
  private final ObjectMapper json;

  public NotificationListener(NotificationInbox inbox, ObjectMapper json) {
    this.inbox = inbox;
    this.json = json;
  }

  @KafkaListener(topics = "${app.notifications.topic}", groupId = "flapa-notification-inbox")
  public void receive(String value) {
    inbox.receive(json.readValue(value, NotificationEvent.class));
  }
}
