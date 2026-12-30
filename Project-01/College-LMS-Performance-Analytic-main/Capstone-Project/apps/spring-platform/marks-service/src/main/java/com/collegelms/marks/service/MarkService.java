package com.collegelms.marks.service;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.collegelms.marks.model.Mark;
import com.collegelms.marks.repository.MarkRepository;
import com.collegelms.marks.web.MarkDtos.MarkRequest;
import com.collegelms.marks.web.MarkDtos.MarkResponse;

@Service
@Transactional(readOnly = true)
public class MarkService {
    private final MarkRepository repository;

    public MarkService(MarkRepository repository) { this.repository = repository; }

    public Page<MarkResponse> search(UUID studentId, UUID courseId, String assessment, Pageable pageable) {
        String normalized = assessment == null || assessment.isBlank() ? null : assessment.strip();
        return repository.search(studentId, courseId, normalized, pageable).map(MarkResponse::from);
    }

    public MarkResponse get(UUID id) { return MarkResponse.from(find(id)); }

    @Transactional
    public MarkResponse create(MarkRequest request) {
        validate(request.score(), request.maxScore());
        Mark mark = new Mark(request.studentId(), request.courseId(), request.assessment().strip(),
                request.score(), request.maxScore());
        return MarkResponse.from(repository.save(mark));
    }

    @Transactional
    public MarkResponse update(UUID id, MarkRequest request) {
        validate(request.score(), request.maxScore());
        Mark mark = find(id);
        mark.update(request.studentId(), request.courseId(), request.assessment().strip(),
                request.score(), request.maxScore());
        return MarkResponse.from(repository.save(mark));
    }

    @Transactional
    public void delete(UUID id) { repository.delete(find(id)); }

    private Mark find(UUID id) {
        return repository.findById(id).orElseThrow(
                () -> new MarkExceptions.MarkNotFoundException("Mark not found."));
    }

    private void validate(BigDecimal score, BigDecimal maxScore) {
        if (score.compareTo(BigDecimal.ZERO) < 0
                || maxScore.compareTo(BigDecimal.ZERO) <= 0
                || score.compareTo(maxScore) > 0) {
            throw new MarkExceptions.InvalidMarkException("Score must be between 0 and maxScore.");
        }
    }
}
