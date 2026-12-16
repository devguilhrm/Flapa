package com.asagitech.management.fleet.application;
import com.asagitech.management.fleet.api.MeterConfiguration;
import java.util.*;
public interface ModelMeterPolicyRepository {
  record Policy(UUID id, UUID modelId, long baseVersion, MeterConfiguration.Mode hourMeter,
      MeterConfiguration.Mode odometer, String reason, UUID actorId) {}
  void lockModel(UUID modelId);
  Optional<Policy> find(UUID id);
  MeterConfiguration current(UUID modelId);
  MeterConfiguration append(Policy policy);
}
