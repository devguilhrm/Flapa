package com.asagitech.management.checklists.adapters.in.http;

import com.asagitech.management.checklists.application.*;
import com.asagitech.management.platform.api.HttpActor;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@Profile("!base")
@RequestMapping("/api/v1/catalog/checklist-drafts")
public class ChecklistDraftController {
  public record Save(long expectedVersion, ChecklistPublication.Checklist definition) {}
  private final ChecklistDraftService drafts;
  public ChecklistDraftController(ChecklistDraftService drafts) { this.drafts = drafts; }
  @io.swagger.v3.oas.annotations.Operation(summary="Salvar rascunho privado de definição", description="Requer catalog:write no perfil autenticado. Mesma versão-base e conteúdo recuperam o recibo; outra carga conflita.")
  @PostMapping("/{id}") public ChecklistDraft save(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @PathVariable UUID id, @RequestBody Save command) {
    return drafts.save(actor.subject(), id, command.expectedVersion(), command.definition());
  }
  @io.swagger.v3.oas.annotations.Operation(summary="Consultar rascunho do autor", description="Requer orders:read no perfil autenticado e autoria do usuário ativo.")
  @GetMapping("/{id}") public ChecklistDraft get(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor, @PathVariable UUID id) {
    return drafts.get(actor.subject(), id);
  }
  @io.swagger.v3.oas.annotations.Operation(summary="Listar rascunhos do autor", description="Requer orders:read no perfil autenticado. Paginação por limit/offset; versões publicadas deixam a lista.")
  @GetMapping public List<ChecklistDraft> list(
      @io.swagger.v3.oas.annotations.Parameter(hidden = true) HttpActor actor,
      @RequestParam(defaultValue="50") int limit, @RequestParam(defaultValue="0") int offset) {
    return drafts.list(actor.subject(), limit, offset);
  }
}
