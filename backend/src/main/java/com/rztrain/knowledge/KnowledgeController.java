package com.rztrain.knowledge;

import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/knowledge")
public class KnowledgeController {

    private final KnowledgeRepository repository;
    private final SessionUserService sessionUserService;

    public KnowledgeController(KnowledgeRepository repository, SessionUserService sessionUserService) {
        this.repository = repository;
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestParam(required = false) String keyword, HttpSession session) {
        sessionUserService.requireLogin(session);
        return repository.findAllByOrderByIdAsc().stream()
                .filter(item -> keyword == null || keyword.isBlank()
                        || contains(item.getTitle(), keyword)
                        || contains(item.getSummary(), keyword)
                        || contains(item.getContent(), keyword)
                        || contains(item.getTags(), keyword)
                        || contains(item.getCategory(), keyword))
                .map(this::toDto)
                .toList();
    }

    private boolean contains(String source, String keyword) {
        return source != null && source.contains(keyword);
    }

    private Map<String, Object> toDto(KnowledgeEntity item) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", item.getId());
        body.put("category", item.getCategory());
        body.put("title", item.getTitle());
        body.put("summary", item.getSummary());
        body.put("content", item.getContent());
        body.put("tags", item.getTags());
        body.put("updatedAt", item.getUpdatedAt());
        return body;
    }
}

