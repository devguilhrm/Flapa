package com.asagitech.management.serviceorders.application;

import java.util.List;

public record OrderPage(List<OrderDetails> items, long total, int limit, int offset) {
  public boolean hasNext() {
    return (long) offset + items.size() < total;
  }
}
