package com.maritime.controller;

import com.maritime.dto.ComplianceDTO;
import com.maritime.service.ComplianceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/compliance")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
@RequiredArgsConstructor
public class ComplianceController {

    private final ComplianceService complianceService;

    @GetMapping("/dashboard")
    public ResponseEntity<ComplianceDTO> getComplianceDashboard() {
        return ResponseEntity.ok(complianceService.getComplianceDashboard());
    }

    @GetMapping("/ship/{shipId}")
    public ResponseEntity<ComplianceDTO> getComplianceByShip(@PathVariable Long shipId) {
        return ResponseEntity.ok(complianceService.getComplianceByShip(shipId));
    }

    @GetMapping("/report/export")
    public ResponseEntity<byte[]> exportComplianceReport() {
        String csvData = complianceService.generateAuditCsvReport();
        byte[] bytes = csvData.getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=Maritime_Compliance_Audit_Report.csv")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }
}