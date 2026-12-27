package com.asagitech.management.notifications.configuration;

import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.notifications.application.*;
import com.asagitech.management.platform.api.TransactionRunner;
import java.time.Clock;
import org.springframework.context.annotation.*;

@Configuration @Profile("!base")
public class NotificationApplicationConfiguration {
  @Bean NotificationPreferences notificationPreferences(NotificationPreferenceStore store,AccessPolicy access,TransactionRunner transactions,Clock clock) {
    return new NotificationPreferences(store,access,transactions,clock);
  }
}
