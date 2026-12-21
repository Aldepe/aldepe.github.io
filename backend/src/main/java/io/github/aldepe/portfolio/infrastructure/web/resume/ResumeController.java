package io.github.aldepe.portfolio.infrastructure.web.resume;

import io.github.aldepe.portfolio.application.resume.GetResumeUseCase;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/{version}/resume")
class ResumeController {

    private final GetResumeUseCase getResume;
    private final ResumeResponseMapper mapper;

    ResumeController(GetResumeUseCase getResume, ResumeResponseMapper mapper) {
        this.getResume = getResume;
        this.mapper = mapper;
    }

    @GetMapping(version = "1")
    ResumeResponse getResume() {
        return mapper.toResponse(getResume.getResume());
    }
}
