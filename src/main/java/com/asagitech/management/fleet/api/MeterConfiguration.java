package com.asagitech.management.fleet.api;
import java.util.UUID;
/** Ausência de configuração histórica é explícita. */
public record MeterConfiguration(UUID id, long version, Mode hourMeter, Mode odometer) {
  public enum Mode { UNCONFIGURED, NOT_APPLICABLE, OPTIONAL, REQUIRED }
  public static MeterConfiguration unconfigured() { return new MeterConfiguration(null,0,Mode.UNCONFIGURED,Mode.UNCONFIGURED); }
}
