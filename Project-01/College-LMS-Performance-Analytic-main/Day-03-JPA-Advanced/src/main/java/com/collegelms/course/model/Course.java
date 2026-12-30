package com.collegelms.course.model;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "course", uniqueConstraints = @UniqueConstraint(name = "uq_course_code", columnNames = "code"))
public class Course {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 30)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false)
    private Integer credits;

    @Column(length = 150)
    private String department;

    @Column(nullable = false)
    private boolean active = true;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "course_enrollment", joinColumns = @JoinColumn(name = "course_id"))
    @Column(name = "student_id", nullable = false)
    private Set<UUID> studentIds = new LinkedHashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Course() {}

    public Course(String code, String name, String description, Integer credits, String department) {
        update(code, name, description, credits, department, true);
    }

    public void update(String code, String name, String description, Integer credits, String department, boolean active) {
        this.code = code;
        this.name = name;
        this.description = description;
        this.credits = credits;
        this.department = department;
        this.active = active;
    }

    public void enroll(UUID studentId) { studentIds.add(studentId); }
    public void unenroll(UUID studentId) { studentIds.remove(studentId); }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() { updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public Integer getCredits() { return credits; }
    public String getDepartment() { return department; }
    public boolean isActive() { return active; }
    public Set<UUID> getStudentIds() { return Set.copyOf(studentIds); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
