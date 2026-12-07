package com.asagitech.management.documents.adapters.out.pdf;

import com.asagitech.management.documents.application.ReportRenderer;
import com.asagitech.management.documents.application.ReportRepository.Source;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.*;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("!base")
public class PdfReportRenderer implements ReportRenderer {
  private static final PDFont FONT = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

  @Override
  public byte[] render(Source source) {
    var lines = new ArrayList<String>();
    lines.add("ORDEM DE SERVIÇO - REVISÃO CONFIRMADA");
    lines.add("Revisão: " + source.revisionId());
    lines.add("SHA-256 do conteúdo:");
    lines.add(source.manifest().hash());
    lines.add("Registro de concordância no sistema; sem certificado digital.");
    lines.add("");
    var fields = source.manifest().fields();
    for (int index = 0; index < fields.size(); ) {
      String key = fields.get(index++);
      if (key.equals("answer")) {
        lines.add("Item: " + fields.get(index++));
        lines.add(fields.get(index++));
        lines.add("Resultado: " + fields.get(index++));
        lines.add("Observação: " + fields.get(index++));
        lines.add("");
      } else if (key.equals("evidence")) {
        lines.add("Evidência: " + fields.get(index++));
        lines.add("SHA-256: " + fields.get(index++));
      } else if (key.equals("finding")) {
        for (String label :
            List.of(
                "Não conformidade",
                "Item",
                "Componente",
                "Tipo de defeito",
                "Criticidade",
                "Descrição")) lines.add(label + ": " + fields.get(index++));
        lines.add("");
      } else {
        lines.add(key.replace('_', ' ') + ": " + fields.get(index++));
      }
    }
    try (var document = new PDDocument();
        var output = new ByteArrayOutputStream()) {
      List<String> wrapped = new ArrayList<>();
      for (String line : lines) wrap(line, wrapped);
      for (int offset = 0; offset < wrapped.size(); offset += 48) {
        var page = new PDPage(PDRectangle.A4);
        document.addPage(page);
        try (var stream = new PDPageContentStream(document, page)) {
          stream.beginText();
          stream.setFont(FONT, 10);
          stream.setLeading(15);
          stream.newLineAtOffset(42, 790);
          for (String line : wrapped.subList(offset, Math.min(offset + 48, wrapped.size()))) {
            stream.showText(line);
            stream.newLine();
          }
          stream.endText();
        }
      }
      document.save(output);
      return output.toByteArray();
    } catch (IOException error) {
      throw new IllegalStateException("Falha ao gerar relatório.", error);
    }
  }

  private static void wrap(String text, List<String> lines) throws IOException {
    for (String paragraph : text.split("\\R", -1)) {
      var line = new StringBuilder();
      for (int point : paragraph.codePoints().toArray()) {
        String character = new String(Character.toChars(point));
        try {
          FONT.encode(character);
        } catch (IllegalArgumentException unsupported) {
          character = "[U+" + Integer.toHexString(point).toUpperCase(java.util.Locale.ROOT) + "]";
        }
        if (FONT.getStringWidth(line + character) / 1000 * 10 > 510) {
          lines.add(line.toString());
          line.setLength(0);
        }
        line.append(character);
      }
      lines.add(line.toString());
    }
  }
}
