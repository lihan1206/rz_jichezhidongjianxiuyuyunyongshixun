package com.rztrain.component;

import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/components")
public class SystemComponentController {

    private final SystemComponentRepository repository;
    private final SessionUserService sessionUserService;

    public SystemComponentController(SystemComponentRepository repository, SessionUserService sessionUserService) {
        this.repository = repository;
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        sessionUserService.requireLogin(session);
        return repository.findAllByOrderByIdAsc().stream().map(this::toDto).toList();
    }

    private Map<String, Object> toDto(SystemComponentEntity component) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", component.getId());
        body.put("code", component.getCode());
        body.put("name", component.getName());
        body.put("description", component.getDescription());
        body.put("status", component.getStatus());
        body.put("positionX", component.getPositionX());
        body.put("positionY", component.getPositionY());
        body.put("tags", component.getTags());
        body.put("updatedAt", component.getUpdatedAt());
        return body;
    }
}

