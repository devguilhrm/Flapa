package com.asagitech.management.notifications.application;
import java.time.Instant;

public record InspectionSummary(boolean enabled,Instant asOf,Long openOrders,Long inProgressOrders,Long completedOrders,Long ordersWithNonconformities) {}
