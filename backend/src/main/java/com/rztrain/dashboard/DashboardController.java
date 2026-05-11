package com.rztrain.dashboard;

import com.rztrain.common.SessionUserService;
import com.rztrain.component.SystemComponentRepository;
import com.rztrain.exam.ExamRepository;
import com.rztrain.fault.FaultRepository;
import com.rztrain.knowledge.KnowledgeRepository;
import com.rztrain.maintenance.MaintenanceStepRepository;
import com.rztrain.result.ResultRepository;
import com.rztrain.training.TrainingRepository;
import com.rztrain.user.UserRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final SessionUserService sessionUserService;
    private final UserRepository userRepository;
    private final KnowledgeRepository knowledgeRepository;
    private final SystemComponentRepository systemComponentRepository;
    private final MaintenanceStepRepository maintenanceStepRepository;
    private final FaultRepository faultRepository;
    private final TrainingRepository trainingRepository;
    private final ExamRepository examRepository;
    private final ResultRepository resultRepository;

    public DashboardController(SessionUserService sessionUserService,
                               UserRepository userRepository,
                               KnowledgeRepository knowledgeRepository,
                               SystemComponentRepository systemComponentRepository,
                               MaintenanceStepRepository maintenanceStepRepository,
                               FaultRepository faultRepository,
                               TrainingRepository trainingRepository,
                               ExamRepository examRepository,
                               ResultRepository resultRepository) {
        this.sessionUserService = sessionUserService;
        this.userRepository = userRepository;
        this.knowledgeRepository = knowledgeRepository;
        this.systemComponentRepository = systemComponentRepository;
        this.maintenanceStepRepository = maintenanceStepRepository;
        this.faultRepository = faultRepository;
        this.trainingRepository = trainingRepository;
        this.examRepository = examRepository;
        this.resultRepository = resultRepository;
    }

    @GetMapping
    public Map<String, Object> summary(HttpSession session) {
        sessionUserService.requireLogin(session);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("users", userRepository.count());
        body.put("knowledge", knowledgeRepository.count());
        body.put("components", systemComponentRepository.count());
        body.put("maintenanceSteps", maintenanceStepRepository.count());
        body.put("faults", faultRepository.count());
        body.put("trainings", trainingRepository.count());
        body.put("exams", examRepository.count());
        body.put("results", resultRepository.count());
        return body;
    }
}

