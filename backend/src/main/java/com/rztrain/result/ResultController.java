package com.rztrain.result;

import com.rztrain.common.SessionUser;
import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/results")
public class ResultController {

    private final ResultRepository repository;
    private final SessionUserService sessionUserService;

    public ResultController(ResultRepository repository, SessionUserService sessionUserService) {
        this.repository = repository;
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        List<ResultEntity> results = "ADMIN".equals(currentUser.getRole())
                ? repository.findAllByOrderByIdDesc()
                : repository.findAllByUserIdOrderByIdDesc(currentUser.getId());
        return results.stream().map(this::toDto).toList();
    }

    private Map<String, Object> toDto(ResultEntity result) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", result.getId());
        body.put("userId", result.getUserId());
        body.put("examId", result.getExamId());
        body.put("examTitle", result.getExamTitle());
        body.put("score", result.getScore());
        body.put("detailJson", result.getDetailJson());
        body.put("submittedAt", result.getSubmittedAt());
        return body;
    }
}

