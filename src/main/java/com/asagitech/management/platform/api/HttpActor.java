package com.asagitech.management.platform.api;

/** Identidade operacional resolvida na borda HTTP, independente do mecanismo de autenticação. */
public record HttpActor(String subject) {}
