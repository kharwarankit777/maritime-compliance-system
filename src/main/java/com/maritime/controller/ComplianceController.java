package com.maritime.controller;

import com.maritime.dto.ComplianceDTO;
import com.maritime.service.ComplianceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/compliance")
@RequiredArgsConstructor
public class ComplianceController {

    private final ComplianceService complianceService;

    @GetMapping("/dashboard")
    public ResponseEntity<ComplianceDTO> getComplianceDashboard() {
        ComplianceDTO dashboard = complianceService.getComplianceDashboard();
        return ResponseEntity.ok(dashboard);
    }

    @GetMapping("/ship/{shipId}")
    public ResponseEntity<ComplianceDTO> getComplianceByShip(@PathVariable Long shipId) {
        ComplianceDTO shipCompliance = complianceService.getComplianceByShip(shipId);
        return ResponseEntity.ok(shipCompliance);
    }

    @GetMapping("/report/export")
    public ResponseEntity<byte[]> exportComplianceReport() {
        String csvData = complianceService.generateAuditCsvReport();
        byte[] bytes = csvData.getBytes();

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=Maritime_Compliance_Audit_Report.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(bytes);
    }
}