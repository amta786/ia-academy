package com.edusphere.erp.controller;

import com.edusphere.erp.entity.VideoMeeting;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.VideoMeetingRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/school/video-meetings")
public class VideoMeetingController {

    private final VideoMeetingRepository videoMeetingRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${livekit.url:}")
    private String livekitUrl;

    @Value("${livekit.api-key:}")
    private String livekitApiKey;

    @Value("${livekit.api-secret:}")
    private String livekitApiSecret;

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
        if (meeting.getId() == null || meeting.getId().isBlank()) {
            meeting.setId("vm_" + UUID.randomUUID().toString().substring(0, 8));
        }
        if (meeting.getMeetingLink() == null || meeting.getMeetingLink().isBlank() || !meeting.getMeetingLink().startsWith("livekit://")) {
            meeting.setMeetingLink("livekit://ia-" + tenantId.toLowerCase() + "-" + meeting.getId().toLowerCase());
        }
        return ResponseEntity.status(201).body(videoMeetingRepository.save(meeting));
    }

    @PostMapping("/{id}/livekit-token")
    public ResponseEntity<Map<String, Object>> issueLiveKitToken(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String tenantId = TenantContext.requireTenantId();
        return videoMeetingRepository.findByIdAndTenantId(id, tenantId).map(meeting -> {
            String roomName = "ia-" + tenantId.toLowerCase() + "-" + meeting.getId().toLowerCase();
            if (livekitUrl == null || livekitUrl.isBlank()
                    || livekitApiKey == null || livekitApiKey.isBlank()
                    || livekitApiSecret == null || livekitApiSecret.isBlank()) {
                return ResponseEntity.ok(Map.<String, Object>of(
                        "configured", false,
                        "roomName", roomName,
                        "message", "LiveKit credentials (LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET) are not configured on the server."
                ));
            }

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String identity = auth != null && auth.getName() != null ? auth.getName() : "user-" + UUID.randomUUID().toString().substring(0, 6);
            String requestedName = body != null ? body.get("participantName") : null;
            String displayName = (requestedName != null && !requestedName.isBlank()) ? requestedName.trim() : identity;

            try {
                String token = signLiveKitJwt(livekitApiKey.trim(), livekitApiSecret.trim(), identity, displayName, roomName);
                return ResponseEntity.ok(Map.<String, Object>of(
                        "configured", true,
                        "serverUrl", livekitUrl.trim(),
                        "token", token,
                        "roomName", roomName
                ));
            } catch (Exception ex) {
                return ResponseEntity.internalServerError().body(Map.<String, Object>of(
                        "error", "Failed to sign LiveKit token"
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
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

    private String signLiveKitJwt(
            String apiKey,
            String apiSecret,
            String identity,
            String name,
            String roomName
    ) throws Exception {
        long nowSec = System.currentTimeMillis() / 1000L;
        Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");

        Map<String, Object> videoGrant = new LinkedHashMap<>();
        videoGrant.put("roomJoin", true);
        videoGrant.put("room", roomName);
        videoGrant.put("canPublish", true);
        videoGrant.put("canSubscribe", true);
        videoGrant.put("canPublishData", true);

        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("iss", apiKey);
        claims.put("sub", identity);
        claims.put("nbf", nowSec);
        claims.put("exp", nowSec + 7200L);
        claims.put("name", name);
        claims.put("video", videoGrant);

        Base64.Encoder encoder = Base64.getUrlEncoder().withoutPadding();
        String encodedHeader = encoder.encodeToString(objectMapper.writeValueAsBytes(header));
        String encodedClaims = encoder.encodeToString(objectMapper.writeValueAsBytes(claims));
        String signingInput = encodedHeader + "." + encodedClaims;

        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(apiSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        String sig = encoder.encodeToString(mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8)));
        return signingInput + "." + sig;
    }
}

