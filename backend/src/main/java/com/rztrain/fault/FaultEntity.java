package com.rztrain.fault;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "faults")
public class FaultEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String symptom;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String cause;

    @Column(name = "options_json", nullable = false, columnDefinition = "LONGTEXT")
    private String optionsJson;

    @Column(name = "correct_option", nullable = false)
    private String correctOption;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String analysis;

    @Column(nullable = false)
    private String difficulty;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getSymptom() { return symptom; }
    public String getCause() { return cause; }
    public String getOptionsJson() { return optionsJson; }
    public String getCorrectOption() { return correctOption; }
    public String getAnalysis() { return analysis; }
    public String getDifficulty() { return difficulty; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}

