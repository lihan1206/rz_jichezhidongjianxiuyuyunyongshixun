package com.rztrain.maintenance;

import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/maintenance-steps")
public class MaintenanceController {

    private final MaintenanceStepRepository repository;
    private final SessionUserService sessionUserService;

    public MaintenanceController(MaintenanceStepRepository repository, SessionUserService sessionUserService) {
        this.repository = repository;
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        sessionUserService.requireLogin(session);
        return repository.findAllByOrderByStepNoAsc().stream().map(this::toDto).toList();
    }

    private Map<String, Object> toDto(MaintenanceStepEntity step) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", step.getId());
        body.put("phase", step.getPhase());
        body.put("stepNo", step.getStepNo());
        body.put("title", step.getTitle());
        body.put("description", step.getDescription());
        body.put("expectedResult", step.getExpectedResult());
        body.put("riskLevel", step.getRiskLevel());
        body.put("updatedAt", step.getUpdatedAt());
        return body;
    }
}

