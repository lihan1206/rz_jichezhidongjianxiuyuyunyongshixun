package com.rztrain.maintenance;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_steps")
public class MaintenanceStepEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String phase;

    @Column(name = "step_no", nullable = false)
    private Integer stepNo;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "expected_result", nullable = false)
    private String expectedResult;

    @Column(name = "risk_level", nullable = false)
    private String riskLevel;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public String getPhase() { return phase; }
    public Integer getStepNo() { return stepNo; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getExpectedResult() { return expectedResult; }
    public String getRiskLevel() { return riskLevel; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}

