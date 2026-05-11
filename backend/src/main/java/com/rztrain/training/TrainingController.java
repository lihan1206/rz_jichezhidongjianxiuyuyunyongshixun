package com.rztrain.training;

import com.rztrain.common.ApiException;
import com.rztrain.common.SessionUser;
import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/trainings")
public class TrainingController {

    private final TrainingRepository repository;
    private final SessionUserService sessionUserService;

    public TrainingController(TrainingRepository repository, SessionUserService sessionUserService) {
        this.repository = repository;
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        List<TrainingEntity> trainings = "ADMIN".equals(currentUser.getRole())
                ? repository.findAllByOrderByIdAsc()
                : repository.findAllByUserIdOrderByIdAsc(currentUser.getId());
        return trainings.stream().map(this::toDto).toList();
    }

    @PostMapping
    public Map<String, Object> create(@Valid @RequestBody TrainingForm form, HttpSession session) {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        TrainingEntity training = new TrainingEntity();
        training.setUserId(currentUser.getId());
        training.setTitle(form.getTitle());
        training.setScenario(form.getScenario());
        training.setStatus(form.getStatus());
        training.setScore(form.getScore());
        training.setNote(form.getNote());
        return toDto(repository.save(training));
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@PathVariable Long id, @Valid @RequestBody TrainingForm form, HttpSession session) {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        TrainingEntity training = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "实训记录不存在"));
        if (!"ADMIN".equals(currentUser.getRole()) && !training.getUserId().equals(currentUser.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN.value(), "无权修改该记录");
        }
        training.setTitle(form.getTitle());
        training.setScenario(form.getScenario());
        training.setStatus(form.getStatus());
        training.setScore(form.getScore());
        training.setNote(form.getNote());
        return toDto(repository.save(training));
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id, HttpSession session) {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        TrainingEntity training = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "实训记录不存在"));
        if (!"ADMIN".equals(currentUser.getRole()) && !training.getUserId().equals(currentUser.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN.value(), "无权删除该记录");
        }
        repository.delete(training);
        return Map.of("success", true);
    }

    private Map<String, Object> toDto(TrainingEntity training) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", training.getId());
        body.put("userId", training.getUserId());
        body.put("title", training.getTitle());
        body.put("scenario", training.getScenario());
        body.put("status", training.getStatus());
        body.put("score", training.getScore());
        body.put("note", training.getNote());
        body.put("createdAt", training.getCreatedAt());
        body.put("updatedAt", training.getUpdatedAt());
        return body;
    }

    public static class TrainingForm {
        @NotBlank(message = "请输入实训标题")
        private String title;
        @NotBlank(message = "请输入实训场景")
        private String scenario;
        @NotBlank(message = "请选择状态")
        private String status;
        @NotNull(message = "请输入分数")
        @Min(value = 0, message = "分数不能小于0")
        private Integer score;
        @NotBlank(message = "请输入实训记录")
        private String note;

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getScenario() { return scenario; }
        public void setScenario(String scenario) { this.scenario = scenario; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public Integer getScore() { return score; }
        public void setScore(Integer score) { this.score = score; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }
}

