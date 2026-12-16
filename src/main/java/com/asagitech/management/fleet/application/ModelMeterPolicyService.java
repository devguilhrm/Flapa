package com.asagitech.management.fleet.application;
import com.asagitech.management.access.api.AccessPolicy;
import com.asagitech.management.fleet.api.MeterConfiguration;
import com.asagitech.management.platform.api.*;
import java.util.*;
public class ModelMeterPolicyService {
  private final ModelMeterPolicyRepository repository;
  private final AccessPolicy access;
  private final TransactionRunner transactions;
  public ModelMeterPolicyService(ModelMeterPolicyRepository repository, AccessPolicy access, TransactionRunner transactions) {
    this.repository=repository; this.access=access; this.transactions=transactions;
  }
  public MeterConfiguration current(String subject, UUID modelId) {
    access.actor(subject); return repository.current(modelId);
  }
  public MeterConfiguration record(String subject, UUID modelId, UUID id, long baseVersion,
      MeterConfiguration.Mode hourMeter, MeterConfiguration.Mode odometer, String reason) {
    UUID actor=access.actor(subject); access.requireManager(actor);
    Objects.requireNonNull(id); Objects.requireNonNull(hourMeter); Objects.requireNonNull(odometer);
    if (baseVersion<0 || hourMeter==MeterConfiguration.Mode.UNCONFIGURED || odometer==MeterConfiguration.Mode.UNCONFIGURED
        || reason==null || reason.isBlank() || reason.strip().length()>4000)
      throw new IllegalArgumentException("Informe aplicabilidade, versão e motivo válidos.");
    var command=new ModelMeterPolicyRepository.Policy(id,modelId,baseVersion,hourMeter,odometer,reason.strip(),actor);
    return transactions.execute(() -> {
      repository.lockModel(modelId);
      var previous=repository.find(id);
      if(previous.isPresent()) {
        if(!previous.get().equals(command)) throw new BusinessException(BusinessException.Kind.CONFLICT,"IDEMPOTENCY_CONFLICT","Comando já utilizado com outro conteúdo.");
        return new MeterConfiguration(id,baseVersion+1,hourMeter,odometer);
      }
      if(repository.current(modelId).version()!=baseVersion)
        throw new BusinessException(BusinessException.Kind.CONFLICT,"VERSION_CONFLICT","A configuração foi alterada. Recarregue preservando sua edição.");
      return repository.append(command);
    });
  }
}
