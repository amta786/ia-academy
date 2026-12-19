package com.edusphere.erp.repository;

import com.edusphere.erp.entity.VideoMeeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VideoMeetingRepository extends JpaRepository<VideoMeeting, String> {
    List<VideoMeeting> findByClassId(String classId);
    List<VideoMeeting> findByStatus(String status);
}
