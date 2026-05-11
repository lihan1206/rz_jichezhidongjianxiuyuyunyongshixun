package com.rztrain.fault;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rztrain.common.ApiException;
import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/faults")
public class FaultController {

    private final FaultRepository repository;
    private final SessionUserService sessionUserService;
    private final ObjectMapper objectMapper;

    public FaultController(FaultRepository repository, SessionUserService sessionUserService, ObjectMapper objectMapper) {
        this.repository = repository;
        this.sessionUserService = sessionUserService;
        this.objectMapper = objectMapper;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) throws Exception {
        sessionUserService.requireLogin(session);
        return repository.findAllByOrderByIdAsc().stream().map(this::toDto).toList();
    }

    @PostMapping("/{id}/diagnose")
    public Map<String, Object> diagnose(@PathVariable Long id, @Valid @RequestBody DiagnoseRequest request, HttpSession session) throws Exception {
        sessionUserService.requireLogin(session);
        FaultEntity fault = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "故障案例不存在"));
        boolean correct = fault.getCorrectOption().equalsIgnoreCase(request.getSelectedOption());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        body.put("correct", correct);
        body.put("score", correct ? 100 : 0);
        body.put("title", fault.getTitle());
        body.put("analysis", fault.getAnalysis());
        body.put("correctOption", fault.getCorrectOption());
        body.put("options", parseOptions(fault.getOptionsJson()));
        return body;
    }

    private Map<String, String> parseOptions(String json) throws Exception {
        return objectMapper.readValue(json, new TypeReference<>() {});
    }

    private Map<String, Object> toDto(FaultEntity fault) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", fault.getId());
        body.put("title", fault.getTitle());
        body.put("symptom", fault.getSymptom());
        body.put("cause", fault.getCause());
        body.put("options", safeOptions(fault.getOptionsJson()));
        body.put("correctOption", fault.getCorrectOption());
        body.put("analysis", fault.getAnalysis());
        body.put("difficulty", fault.getDifficulty());
        body.put("updatedAt", fault.getUpdatedAt());
        return body;
    }

    private Map<String, String> safeOptions(String json) {
        try {
            return parseOptions(json);
        } catch (Exception ex) {
            return Map.of();
        }
    }

    public static class DiagnoseRequest {
        @NotBlank(message = "请选择诊断选项")
        private String selectedOption;

        public String getSelectedOption() {
            return selectedOption;
        }

        public void setSelectedOption(String selectedOption) {
            this.selectedOption = selectedOption;
        }
    }
}

