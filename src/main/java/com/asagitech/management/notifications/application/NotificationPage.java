package com.asagitech.management.notifications.application;
import java.util.*;

public record NotificationPage(List<Map<String,Object>> items,long total,long unreadTotal,int limit,int offset) {
  public boolean hasNext() {return (long)offset+items.size()<total;}
}
