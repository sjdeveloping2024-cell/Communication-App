const socket = io();
let localStream;
let peerConnection;
let otherUserId;

const callBtn = document.getElementById("call-btn");
const endBtn = document.getElementById("end-btn");
const distanceMeter = document.getElementById("distance-meter");
const warning = document.getElementById("warning");
const status = document.getElementById("status");

const configuration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

socket.emit("join", { name: "User" });

socket.on("signal", async (data) => {
  if (!peerConnection) await startCall(false, data.sender);

  await peerConnection.setRemoteDescription(new RTCSessionDescription(data.signal));
  if (data.signal.type === "offer") {
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    socket.emit("signal", { signal: answer, target: data.sender });
  }
});

socket.on("distance", (distance) => {
  // Animate distance (smooth transition)
  let current = parseInt(distanceMeter.innerText.replace("Distance: ", ""));
  let target = distance;
  let step = current < target ? 1 : -1;
  const interval = setInterval(() => {
    current += step;
    distanceMeter.innerText = `Distance: ${current} m`;
    if (current === target) clearInterval(interval);

    // Auto-mute if out of range (>50m)
    if (current > 50) {
      warning.style.display = "block";
      if (localStream) localStream.getAudioTracks()[0].enabled = false;
    } else {
      warning.style.display = "none";
      if (localStream) localStream.getAudioTracks()[0].enabled = true;
    }
  }, 50);
});

callBtn.onclick = () => startCall(true);
endBtn.onclick = () => {
  if (peerConnection) peerConnection.close();
  peerConnection = null;
  status.innerText = "Call ended";
};

// Start WebRTC call
async function startCall(isCaller, targetId) {
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  peerConnection = new RTCPeerConnection(configuration);
  peerConnection.ontrack = (event) => {
    const audioEl = document.createElement("audio");
    audioEl.srcObject = event.streams[0];
    audioEl.autoplay = true;
    document.body.appendChild(audioEl);
  };
  localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

  if (isCaller) {
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    // send to the other connected user
    // pick first connected user
    otherUserId = Object.keys(socket.io.engine.clients)?.[0];
    if (otherUserId) socket.emit("signal", { signal: offer, target: otherUserId });
  }
}
