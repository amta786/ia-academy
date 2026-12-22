package com.edusphere.erp.controller;

import com.edusphere.erp.entity.VideoMeeting;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.VideoMeetingRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/school/video-meetings")
public class VideoMeetingController {

    private final VideoMeetingRepository videoMeetingRepository;

    public VideoMeetingController(VideoMeetingRepository videoMeetingRepository) {
        this.videoMeetingRepository = videoMeetingRepository;
    }

    @GetMapping
    public List<VideoMeeting> getAllMeetings() {
        String tenantId = TenantContext.requireTenantId();
        return videoMeetingRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<VideoMeeting> scheduleMeeting(@RequestBody VideoMeeting meeting) {
        String tenantId = TenantContext.requireTenantId();
        meeting.setTenantId(tenantId);
        if (meeting.getMeetingLink() == null || meeting.getMeetingLink().isBlank()) {
            meeting.setMeetingLink("https://meet.iaacademy.edu/" + UUID.randomUUID().toString().substring(0, 8));
        }
        return ResponseEntity.status(201).body(videoMeetingRepository.save(meeting));
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<VideoMeeting> startMeeting(@PathVariable String id) {
        String tenantId = TenantContext.requireTenantId();
        return videoMeetingRepository.findByIdAndTenantId(id, tenantId).map(meeting -> {
            meeting.setStatus("live");
            if (meeting.getParticipantsCount() == null || meeting.getParticipantsCount() == 0) {
                meeting.setParticipantsCount(28);
            }
            return ResponseEntity.ok(videoMeetingRepository.save(meeting));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/end")
    public ResponseEntity<VideoMeeting> endMeeting(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String tenantId = TenantContext.requireTenantId();
        return videoMeetingRepository.findByIdAndTenantId(id, tenantId).map(meeting -> {
            meeting.setStatus("ended");
            String recUrl = body != null ? body.get("recordingUrl") : null;
            if (recUrl != null && !recUrl.isBlank()) {
                meeting.setRecordingUrl(recUrl);
            } else if (meeting.getRecordingUrl() == null || meeting.getRecordingUrl().isBlank()) {
                meeting.setRecordingUrl("https://recordings.iaacademy.edu/" + id);
            }
            return ResponseEntity.ok(videoMeetingRepository.save(meeting));
        }).orElse(ResponseEntity.notFound().build());
    }
}
