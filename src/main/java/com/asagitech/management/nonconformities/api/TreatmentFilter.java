package com.asagitech.management.nonconformities.api;

import java.time.Instant;
import java.util.UUID;

/** Recorte da consulta central; intervalo de abertura [from,to). */
public record TreatmentFilter(UUID responsible, String status, String query, UUID equipment,
    String severity, Instant from, Instant to) {}
