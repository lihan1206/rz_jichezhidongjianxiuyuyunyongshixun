package com.rztrain.exam;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rztrain.common.ApiException;
import com.rztrain.common.SessionUser;
import com.rztrain.common.SessionUserService;
import com.rztrain.result.ResultEntity;
import com.rztrain.result.ResultRepository;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/exams")
public class ExamController {

    private final ExamRepository examRepository;
    private final ResultRepository resultRepository;
    private final SessionUserService sessionUserService;
    private final ObjectMapper objectMapper;

    public ExamController(ExamRepository examRepository,
                          ResultRepository resultRepository,
                          SessionUserService sessionUserService,
                          ObjectMapper objectMapper) {
        this.examRepository = examRepository;
        this.resultRepository = resultRepository;
        this.sessionUserService = sessionUserService;
        this.objectMapper = objectMapper;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        sessionUserService.requireLogin(session);
        return examRepository.findAllByOrderByIdAsc().stream().map(this::toSummary).toList();
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable Long id, HttpSession session) throws Exception {
        sessionUserService.requireLogin(session);
        ExamEntity exam = examRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "考核不存在"));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", exam.getId());
        body.put("title", exam.getTitle());
        body.put("description", exam.getDescription());
        body.put("durationMinutes", exam.getDurationMinutes());
        body.put("totalScore", exam.getTotalScore());
        body.put("active", exam.getActive());
        body.put("questions", parseQuestions(exam.getQuestionsJson()));
        return body;
    }

    @PostMapping("/{id}/submit")
    public Map<String, Object> submit(@PathVariable Long id, @Valid @RequestBody ExamSubmitRequest request, HttpSession session) throws Exception {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        ExamEntity exam = examRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "考核不存在"));
        List<Map<String, Object>> questions = parseQuestions(exam.getQuestionsJson());
        Map<String, String> answers = request.getAnswers();
        List<Map<String, Object>> detail = new ArrayList<>();
        int score = 0;

        for (Map<String, Object> question : questions) {
            String qid = String.valueOf(question.get("id"));
            String correct = String.valueOf(question.get("answer"));
            Integer questionScore = Integer.parseInt(String.valueOf(question.get("score")));
            String selected = answers.getOrDefault(qid, "");
            boolean correctHit = correct.equalsIgnoreCase(selected);
            if (correctHit) {
                score += questionScore;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", qid);
            row.put("stem", question.get("stem"));
            row.put("selected", selected);
            row.put("correct", correct);
            row.put("score", correctHit ? questionScore : 0);
            detail.add(row);
        }

        ResultEntity result = new ResultEntity();
        result.setUserId(currentUser.getId());
        result.setExamId(exam.getId());
        result.setExamTitle(exam.getTitle());
        result.setScore(score);
        result.setDetailJson(objectMapper.writeValueAsString(detail));
        resultRepository.save(result);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        body.put("score", score);
        body.put("totalScore", exam.getTotalScore());
        body.put("detail", detail);
        body.put("resultId", result.getId());
        return body;
    }

    private List<Map<String, Object>> parseQuestions(String json) throws Exception {
        JsonNode root = objectMapper.readTree(json);
        List<Map<String, Object>> questions = new ArrayList<>();
        for (JsonNode node : root) {
            Map<String, Object> question = new LinkedHashMap<>();
            question.put("id", node.get("id").asText());
            question.put("stem", node.get("stem").asText());
            question.put("options", objectMapper.convertValue(node.get("options"), Map.class));
            question.put("answer", node.get("answer").asText());
            question.put("score", node.get("score").asInt());
            questions.add(question);
        }
        return questions;
    }

    private Map<String, Object> toSummary(ExamEntity exam) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", exam.getId());
        body.put("title", exam.getTitle());
        body.put("description", exam.getDescription());
        body.put("durationMinutes", exam.getDurationMinutes());
        body.put("totalScore", exam.getTotalScore());
        body.put("active", exam.getActive());
        return body;
    }

    public static class ExamSubmitRequest {
        @NotEmpty(message = "请提交作答结果")
        private Map<String, String> answers;

        public Map<String, String> getAnswers() {
            return answers;
        }

        public void setAnswers(Map<String, String> answers) {
            this.answers = answers;
        }
    }
}

