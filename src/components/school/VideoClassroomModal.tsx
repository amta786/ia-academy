import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type LocalTrackPublication,
  type RemoteParticipant,
  type RemoteTrack,
} from 'livekit-client';
import {
  Check,
  Copy,
  Mic,
  MicOff,
  Monitor,
  PhoneOff,
  Radio,
  Send,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import type { Student, VideoMeeting } from '../../types';
import { ensureBackendAuth, fetchLiveKitToken } from '../../lib/apiClient';

interface VideoClassroomModalProps {
  meeting: VideoMeeting;
  tenantName: string;
  tenantSlug: string;
  currentUserEmail: string;
  currentUserName: string;
  students: Student[];
  onEndMeeting: (meetingId: string, presentStudentIds: string[]) => void;
  onCloseOnly: () => void;
}

export const toLiveKitRoomName = (meeting: VideoMeeting, tenantId?: string): string => {
  if (meeting.meetingLink && meeting.meetingLink.startsWith('livekit://')) {
    return meeting.meetingLink.replace('livekit://', '');
  }
  const safeTenant = (tenantId || meeting.tenantId || 'school').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const safeId = (meeting.id || 'room').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return `ia-${safeTenant}-${safeId}`;
};

interface ParticipantTileData {
  identity: string;
  name: string;
  isLocal: boolean;
  videoTrack: Track | null;
  screenTrack: Track | null;
  audioEnabled: boolean;
}

const TrackVideo: React.FC<{ track: Track; muted?: boolean; className?: string }> = ({
  track,
  muted = false,
  className = '',
}) => {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return <video ref={ref} autoPlay playsInline muted={muted} className={className} />;
};

const TrackAudio: React.FC<{ track: Track }> = ({ track }) => {
  const ref = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return <audio ref={ref} autoPlay />;
};

export const VideoClassroomModal: React.FC<VideoClassroomModalProps> = ({
  meeting,
  tenantName,
  currentUserEmail,
  currentUserName,
  students,
  onEndMeeting,
  onCloseOnly,
}) => {
  const fallbackRoom = toLiveKitRoomName(meeting);
  const [roomName, setRoomName] = useState(fallbackRoom);
  const [liveKitStatus, setLiveKitStatus] = useState<
    'connecting' | 'connected' | 'local_studio' | 'error'
  >('connecting');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [camEnabled, setCamEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [tiles, setTiles] = useState<ParticipantTileData[]>([]);
  const [remoteAudioTracks, setRemoteAudioTracks] = useState<Array<{ sid: string; track: Track }>>([]);
  const [presentStudentIds, setPresentStudentIds] = useState<string[]>(() => students.map(s => s.id));
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<
    Array<{ id: string; sender: string; text: string; time: string }>
  >([
    {
      id: 'welcome',
      sender: meeting.teacherName,
      text: `Welcome to ${meeting.subject} (${meeting.className}-${meeting.section}).`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const roomRef = useRef<Room | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const stopLocalFallbackTracks = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  };

  const syncParticipantsFromRoom = useCallback((room: Room) => {
    const nextTiles: ParticipantTileData[] = [];

    const lp = room.localParticipant;
    let localCam: Track | null = null;
    let localScreen: Track | null = null;
    let localAudio = false;
    lp.trackPublications.forEach((pub: LocalTrackPublication) => {
      if (pub.track) {
        if (pub.source === Track.Source.ScreenShare) localScreen = pub.track;
        else if (pub.kind === Track.Kind.Video) localCam = pub.track;
        else if (pub.kind === Track.Kind.Audio && !pub.isMuted) localAudio = true;
      }
    });
    nextTiles.push({
      identity: lp.identity || 'local',
      name: lp.name || currentUserName,
      isLocal: true,
      videoTrack: localCam,
      screenTrack: localScreen,
      audioEnabled: localAudio,
    });

    const audioList: Array<{ sid: string; track: Track }> = [];
    room.remoteParticipants.forEach((rp: RemoteParticipant) => {
      let cam: Track | null = null;
      let screen: Track | null = null;
      let micOn = false;
      rp.trackPublications.forEach(pub => {
        if (pub.track) {
          if (pub.source === Track.Source.ScreenShare) screen = pub.track;
          else if (pub.kind === Track.Kind.Video) cam = pub.track;
          else if (pub.kind === Track.Kind.Audio) {
            micOn = !pub.isMuted;
            audioList.push({ sid: pub.trackSid, track: pub.track });
          }
        }
      });
      nextTiles.push({
        identity: rp.identity,
        name: rp.name || rp.identity,
        isLocal: false,
        videoTrack: cam,
        screenTrack: screen,
        audioEnabled: micOn,
      });
    });

    setTiles(nextTiles);
    setRemoteAudioTracks(audioList);
    const liveNames = new Set(nextTiles.map(t => t.name.trim().toLowerCase()));
    setPresentStudentIds(prev => {
      const merged = new Set(prev);
      students.forEach(s => {
        if (liveNames.has(s.name.trim().toLowerCase())) {
          merged.add(s.id);
        }
      });
      return Array.from(merged);
    });
  }, [currentUserName, students]);

  useEffect(() => {
    let cancelled = false;

    const connectLiveKit = async () => {
      setLiveKitStatus('connecting');
      setStatusMessage('Requesting LiveKit session token...');

      await ensureBackendAuth(currentUserEmail);
      const res = await fetchLiveKitToken(meeting.id, currentUserName);
      if (cancelled) return;

      if (!res.ok || !res.data) {
        setLiveKitStatus('local_studio');
        setStatusMessage(
          res.error || 'Could not reach token endpoint. Running local Camera / Screen Studio.'
        );
        return;
      }

      if (res.data.roomName) {
        setRoomName(res.data.roomName);
      }

      if (!res.data.configured || !res.data.token || !res.data.serverUrl) {
        setLiveKitStatus('local_studio');
        setStatusMessage(
          res.data.message ||
            'Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET on the server to connect multi-user LiveKit rooms.'
        );
        return;
      }

      try {
        const room = new Room({ adaptiveStream: true, dynacast: true });
        roomRef.current = room;

        const refresh = () => {
          if (!cancelled) syncParticipantsFromRoom(room);
        };

        room
          .on(RoomEvent.ParticipantConnected, refresh)
          .on(RoomEvent.ParticipantDisconnected, refresh)
          .on(RoomEvent.TrackSubscribed, (_track: RemoteTrack) => refresh())
          .on(RoomEvent.TrackUnsubscribed, refresh)
          .on(RoomEvent.TrackMuted, refresh)
          .on(RoomEvent.TrackUnmuted, refresh)
          .on(RoomEvent.LocalTrackPublished, refresh)
          .on(RoomEvent.LocalTrackUnpublished, refresh)
          .on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
            if (!cancelled && state === ConnectionState.Disconnected) {
              setLiveKitStatus('local_studio');
            }
          })
          .on(RoomEvent.DataReceived, (payload: Uint8Array, participant?: RemoteParticipant) => {
            try {
              const parsed = JSON.parse(new TextDecoder().decode(payload)) as {
                sender?: string;
                text?: string;
              };
              if (parsed.text) {
                setMessages(prev => [
                  ...prev,
                  {
                    id: `lk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    sender: parsed.sender || participant?.name || 'Participant',
                    text: parsed.text!,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  },
                ]);
              }
            } catch {
              // ignore malformed data packets
            }
          });

        await room.connect(res.data.serverUrl, res.data.token);
        if (cancelled) {
          await room.disconnect();
          return;
        }
        setLiveKitStatus('connected');
        setStatusMessage(null);
        syncParticipantsFromRoom(room);
      } catch (err) {
        if (!cancelled) {
          setLiveKitStatus('local_studio');
          setStatusMessage(
            err instanceof Error
              ? `LiveKit connection fallback (${err.message}). Using Local Camera / Screen Studio.`
              : 'LiveKit unavailable. Using Local Camera / Screen Studio.'
          );
        }
      }
    };

    void connectLiveKit();

    return () => {
      cancelled = true;
      if (roomRef.current) {
        void roomRef.current.disconnect();
        roomRef.current = null;
      }
      stopLocalFallbackTracks();
    };
  }, [meeting.id, currentUserEmail, currentUserName, syncParticipantsFromRoom]);

  const toggleCamera = async () => {
    setMediaError(null);
    const next = !camEnabled;

    if (liveKitStatus === 'connected' && roomRef.current) {
      try {
        await roomRef.current.localParticipant.setCameraEnabled(next);
        setCamEnabled(next);
        syncParticipantsFromRoom(roomRef.current);
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : 'Unable to toggle LiveKit camera.');
      }
      return;
    }

    if (!next && !micEnabled) {
      stopLocalFallbackTracks();
      setCamEnabled(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: next, audio: micEnabled });
      stopLocalFallbackTracks();
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setCamEnabled(next);
      setScreenSharing(false);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Camera permission unavailable.');
    }
  };

  const toggleMic = async () => {
    setMediaError(null);
    const next = !micEnabled;

    if (liveKitStatus === 'connected' && roomRef.current) {
      try {
        await roomRef.current.localParticipant.setMicrophoneEnabled(next);
        setMicEnabled(next);
        syncParticipantsFromRoom(roomRef.current);
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : 'Unable to toggle LiveKit microphone.');
      }
      return;
    }

    if (!next && !camEnabled) {
      stopLocalFallbackTracks();
      setMicEnabled(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: camEnabled, audio: next });
      stopLocalFallbackTracks();
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setMicEnabled(next);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Microphone permission unavailable.');
    }
  };

  const toggleScreenShare = async () => {
    setMediaError(null);
    const next = !screenSharing;

    if (liveKitStatus === 'connected' && roomRef.current) {
      try {
        await roomRef.current.localParticipant.setScreenShareEnabled(next);
        setScreenSharing(next);
        syncParticipantsFromRoom(roomRef.current);
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : 'Screen share cancelled or blocked.');
      }
      return;
    }

    if (!next) {
      stopLocalFallbackTracks();
      setScreenSharing(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      stopLocalFallbackTracks();
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      setScreenSharing(true);
      setCamEnabled(false);
      const [vt] = stream.getVideoTracks();
      if (vt) {
        vt.onended = () => setScreenSharing(false);
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Screen share unavailable.');
    }
  };

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomName);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;

    if (liveKitStatus === 'connected' && roomRef.current) {
      const bytes = new TextEncoder().encode(
        JSON.stringify({ sender: currentUserName, text: trimmed })
      );
      try {
        await roomRef.current.localParticipant.publishData(bytes, { reliable: true });
      } catch {
        // still display locally
      }
    }

    setMessages(prev => [
      ...prev,
      {
        id: `msg_${Date.now()}`,
        sender: currentUserName,
        text: trimmed,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setChatInput('');
  };

  const cleanupAndLeave = () => {
    if (roomRef.current) {
      void roomRef.current.disconnect();
      roomRef.current = null;
    }
    stopLocalFallbackTracks();
    onCloseOnly();
  };

  const cleanupAndEnd = () => {
    if (roomRef.current) {
      void roomRef.current.disconnect();
      roomRef.current = null;
    }
    stopLocalFallbackTracks();
    onEndMeeting(meeting.id, presentStudentIds);
  };

  const toggleStudentPresence = (studentId: string) => {
    setPresentStudentIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-950/95 z-50 flex flex-col">
      {remoteAudioTracks.map(item => (
        <TrackAudio key={item.sid} track={item.track} />
      ))}

      <div className="bg-slate-900 border-b border-slate-800 px-4 lg:px-6 py-3 flex flex-wrap justify-between items-center gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Radio
              className={`w-4 h-4 ${
                liveKitStatus === 'connected' ? 'text-emerald-400 animate-pulse' : 'text-indigo-400'
              }`}
            />
            <h3 className="text-base font-semibold text-white truncate">{meeting.title}</h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
              {liveKitStatus === 'connected'
                ? 'LiveKit Connected'
                : liveKitStatus === 'connecting'
                ? 'Connecting LiveKit...'
                : 'LiveKit Studio Preview'}
            </span>
          </div>
          <p className="text-xs text-slate-400 truncate mt-0.5">
            {tenantName} · {meeting.subject} · {meeting.className}-{meeting.section} · Room:{' '}
            <span className="font-mono text-indigo-300">{roomName}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyRoomCode}
            className="px-3 py-1.5 bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg hover:bg-slate-700 flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Room Copied' : 'Copy Room ID'}</span>
          </button>

          <button
            type="button"
            onClick={cleanupAndLeave}
            className="px-3 py-1.5 bg-slate-800 text-slate-300 text-xs font-medium rounded-lg hover:bg-slate-700"
          >
            Leave
          </button>

          <button
            type="button"
            onClick={cleanupAndEnd}
            className="px-3.5 py-1.5 bg-rose-600 text-white text-xs font-medium rounded-lg hover:bg-rose-500 flex items-center gap-1.5"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span>End & Save Attendance</span>
          </button>
        </div>
      </div>

      <div className="flex-1 p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-4 gap-4 overflow-hidden">
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col justify-between overflow-hidden">
          {statusMessage && (
            <div className="mb-3 px-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-2">
              <span>{statusMessage}</span>
              <span className="font-mono text-indigo-400 shrink-0">{roomName}</span>
            </div>
          )}

          {liveKitStatus === 'connected' ? (
            <div
              className={`flex-1 grid gap-3 overflow-y-auto ${
                tiles.length <= 1
                  ? 'grid-cols-1'
                  : tiles.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
              }`}
            >
              {tiles.map(tile => {
                const activeTrack = tile.screenTrack || tile.videoTrack;
                return (
                  <div
                    key={tile.identity}
                    className="relative bg-slate-950 border border-slate-800 rounded-lg overflow-hidden min-h-[220px] flex items-center justify-center"
                  >
                    {activeTrack ? (
                      <TrackVideo
                        track={activeTrack}
                        muted={tile.isLocal}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <div className="w-14 h-14 rounded-full bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center mx-auto mb-2 text-lg font-semibold text-indigo-300">
                          {tile.name.slice(0, 2).toUpperCase()}
                        </div>
                        <p className="text-xs text-slate-400">Camera off</p>
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between bg-slate-950/80 px-2.5 py-1 rounded text-xs">
                      <span className="text-white font-medium truncate">
                        {tile.name} {tile.isLocal ? '(You)' : ''}
                      </span>
                      <span className={tile.audioEnabled ? 'text-emerald-400' : 'text-slate-400'}>
                        {tile.audioEnabled ? 'Mic On' : 'Muted'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 relative rounded-lg overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center min-h-[260px]">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${camEnabled || screenSharing ? 'block' : 'hidden'}`}
              />
              {!camEnabled && !screenSharing && (
                <div className="text-center p-6 max-w-md">
                  <Video className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
                  <p className="text-sm font-medium text-white">LiveKit Classroom Stage Ready</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Use the controls below to test your camera, microphone, or screen share. Configure{' '}
                    <span className="font-mono text-slate-200">LIVEKIT_URL</span>,{' '}
                    <span className="font-mono text-slate-200">LIVEKIT_API_KEY</span>, and{' '}
                    <span className="font-mono text-slate-200">LIVEKIT_API_SECRET</span> on the server for multi-user LiveKit WebRTC rooms.
                  </p>
                </div>
              )}
            </div>
          )}

          {mediaError && (
            <div className="mt-3 px-3 py-2 rounded-md bg-rose-950/60 border border-rose-800 text-rose-200 text-xs">
              {mediaError}
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void toggleCamera()}
              className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 ${
                camEnabled ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              <span>{camEnabled ? 'Camera On' : 'Start Camera'}</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleMic()}
              className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 ${
                micEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              <span>{micEnabled ? 'Mic Active' : 'Unmute Mic'}</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-2 ${
                screenSharing ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>{screenSharing ? 'Stop Sharing' : 'Share Screen'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col gap-4 overflow-hidden">
          <div className="overflow-y-auto max-h-52">
            <div className="flex items-center justify-between gap-2 text-sm font-semibold text-white mb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" />
                <span>Roster ({presentStudentIds.length}/{students.length})</span>
              </div>
              <span className="text-[10px] font-normal text-slate-400">Tap to toggle</span>
            </div>
            {students.length === 0 ? (
              <p className="text-xs text-slate-500">No enrolled students in this workspace yet.</p>
            ) : (
              students.map(st => {
                const isPresent = presentStudentIds.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleStudentPresence(st.id)}
                    className="w-full flex items-center justify-between text-xs py-2 border-b border-slate-800 last:border-b-0 hover:bg-slate-800/40 px-1 rounded text-left"
                  >
                    <span className="text-slate-200 truncate">{st.name}</span>
                    <span className={`shrink-0 font-medium ${isPresent ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isPresent ? 'Present' : 'Absent'}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex-1 flex flex-col border-t border-slate-800 pt-3 min-h-[160px]">
            <h4 className="text-xs font-semibold text-slate-300 mb-2">Live Classroom Chat</h4>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {messages.map(msg => (
                <div key={msg.id} className="bg-slate-950 border border-slate-800 rounded-md p-2 text-xs">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span className="font-medium text-indigo-300">{msg.sender}</span>
                    <span>{msg.time}</span>
                  </div>
                  <p className="text-slate-200 mt-1">{msg.text}</p>
                </div>
              ))}
            </div>
            <form onSubmit={e => void sendChat(e)} className="mt-2 flex gap-2">
              <input
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Message class..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
