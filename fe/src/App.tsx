import { useRef, useState } from 'react'
import sceneImage from './assets/image.png'
import flagVideo from './assets/Video loop cờ bay phấp phới trong cảnh nền tĩnh.mp4'
import './App.css'

const speechAudioUrl = 'https://hochiminh.vn/upload/3000001/20251024/cd80510c4c31f8f1b26e234bcfa7658c01_-_Tuyen_ngon_doc_lap_103854.mp3'

type Participant = {
  id: number
  name: string
  color: string
  left: number
  top: number
  outfit: 'military' | 'white-shirt' | 'ao-dai'
}

type FormationOptions = {
  yaw: number
  pitch: number
  unit: number
  cols: number
  depth: number
  colGap: number
  rowGap: number
  stagger: number
  maxRows: number
}

type FormationSlot = {
  index: number
  row: number
  col: number
  x: number
  y: number
  scale: number
  z: number
  opacity: number
}

// Một nơi duy nhất để tinh chỉnh mật độ và phối cảnh đội hình.
const formationOptions: FormationOptions = {
  yaw: -28,
  pitch: 18,
  unit: 1.35,
  cols: 14,
  depth: 0.14,
  colGap: 46,
  rowGap: 30,
  stagger: 0.5,
  maxRows: 10,
}

function buildFormation(count: number, options: FormationOptions = formationOptions): FormationSlot[] {
  if (count <= 0) return []

  const rows = Math.ceil(count / options.cols)
  // Khi có quá nhiều hàng, nén khoảng cách để đội hình vẫn nằm trong sân.
  const compression = rows > options.maxRows ? options.maxRows / rows : 1
  const compressedColGap = options.colGap * compression
  const compressedRowGap = options.rowGap * compression

  return Array.from({ length: count }, (_, index) => {
    // Người mới nhất đứng hàng gần; người cũ tự lùi về hàng xa để không bị che.
    const placementIndex = count - 1 - index
    const row = Math.floor(placementIndex / options.cols)
    const firstIndex = row * options.cols
    const peopleInRow = Math.min(options.cols, count - firstIndex)
    const col = placementIndex - firstIndex
    const distance = 1 + options.depth * row
    const scale = 1 / distance
    const rowWidth = (peopleInRow - 1) * compressedColGap * scale
    const centerOffset = -rowWidth / 2
    const staggerOffset = row % 2 === 1 ? compressedColGap * scale * options.stagger : 0

    // Hàng xa dồn sát hàng trước theo công thức phối cảnh một điểm.
    let y = 0
    for (let currentRow = 1; currentRow <= row; currentRow += 1) {
      y -= compressedRowGap / (1 + options.depth * currentRow)
    }

    // Xoay mặt sân theo yaw rồi nghiêng theo pitch để tạo góc nhìn lệch.
    const yawAngle = (options.yaw * Math.PI) / 180
    const pitchAngle = (options.pitch * Math.PI) / 180
    const baseX = centerOffset - staggerOffset / 2 + col * compressedColGap * scale + staggerOffset
    const yawX = baseX * Math.cos(yawAngle) - y * Math.sin(yawAngle)
    const yawDepth = baseX * Math.sin(yawAngle) + y * Math.cos(yawAngle)
    const x = yawX
    const projectedY = yawDepth * Math.sin(pitchAngle) + y * Math.cos(pitchAngle)
    const pitchScale = Math.max(0.35, Math.cos(pitchAngle) + (row * 0.015 * Math.sin(pitchAngle)))

    return {
      index,
      row,
      col,
      // Bù nửa bước stagger để tâm của hàng cuối vẫn nằm đúng giữa vùng sân.
      x,
      y: projectedY,
      scale: scale * pitchScale * options.unit,
      z: (rows - row) * 10,
      opacity: 1 - row * 0.03,
    }
  })
}

const maxParticipants = 200

const names = ['Mai Phương', 'Quốc Việt', 'Thanh Bình', 'Hải Yến', 'Gia Hân']

function getCrowdPosition(id: number) {
  const index = id - 1
  const column = index % 5
  const row = Math.floor(index / 5) % 4
  return {
    left: 60 + column * 7 + row * 1.5,
    top: 78 + row * 6,
  }
}

const initialParticipants: Participant[] = [
  { id: 1, name: 'Minh Anh', color: '#b9c6d0', ...getCrowdPosition(1), outfit: 'white-shirt' },
  { id: 2, name: 'Hoàng Nam', color: '#53664c', ...getCrowdPosition(2), outfit: 'military' },
  { id: 3, name: 'Lan Chi', color: '#e9e3d5', ...getCrowdPosition(3), outfit: 'ao-dai' },
  { id: 4, name: 'Đức Thành', color: '#53664c', ...getCrowdPosition(4), outfit: 'military' },
  { id: 5, name: 'Ngọc Hà', color: '#f1e6d0', ...getCrowdPosition(5), outfit: 'ao-dai' },
  { id: 6, name: 'Tuấn Khang', color: '#b9c6d0', ...getCrowdPosition(6), outfit: 'white-shirt' },
]

function App() {
  const [participants, setParticipants] = useState(initialParticipants)
  const [isPlaying, setIsPlaying] = useState(false)
  const [formationYaw, setFormationYaw] = useState(formationOptions.yaw)
  const [formationPitch, setFormationPitch] = useState(formationOptions.pitch)
  const audioRef = useRef<HTMLAudioElement>(null)

  function simulateComment() {
    if (participants.length >= maxParticipants) return
    const id = participants.length + 1
    const name = names[(id - 1) % names.length]
    const position = getCrowdPosition(id)
    setParticipants((current) => [
      ...current,
      {
        id,
        name,
        color: id % 3 === 0 ? '#e9e3d5' : id % 2 === 0 ? '#53664c' : '#b9c6d0',
        ...position,
        outfit: id % 3 === 0 ? 'ao-dai' : id % 2 === 0 ? 'military' : 'white-shirt',
      },
    ])
  }

  function addParticipants(amount: number) {
    setParticipants((current) => {
      const additions: Participant[] = Array.from({ length: Math.min(amount, maxParticipants - current.length) }, (_, offset) => {
        const id = current.length + offset + 1
        return {
          id,
          name: names[(id - 1) % names.length],
          color: id % 3 === 0 ? '#e9e3d5' : id % 2 === 0 ? '#53664c' : '#b9c6d0',
          ...getCrowdPosition(id),
          outfit: id % 3 === 0 ? 'ao-dai' as const : id % 2 === 0 ? 'military' as const : 'white-shirt' as const,
        }
      })
      return [...current, ...additions]
    })
  }

  async function toggleAudio() {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
      return
    }
    await audioRef.current.play()
    setIsPlaying(true)
  }

  const formationBlocks = [{
    participants: participants.slice(0, maxParticipants),
    formation: buildFormation(participants.length, { ...formationOptions, yaw: formationYaw, pitch: formationPitch }),
  }]

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">02</span><span>QUẢNG TRƯỜNG<br /><b>ĐỘC LẬP</b></span></div>
        <div className="live-status"><span className="pulse" /> ĐANG TRỰC TIẾP <span className="divider" /> 02.09.1945</div>
        <div className="top-actions"><span className="viewer-count">◉ {participants.length * 128}</span><button className="icon-button" aria-label="Cài đặt">•••</button></div>
      </header>

      <section className="hero-copy">
        <div><p className="eyebrow">Một khoảnh khắc · Hàng triệu tiếng nói</p><h1>Cùng đứng trong<br /><em>ngày độc lập.</em></h1></div>
        <div className="intro"><p>Mỗi lời chào trên livestream là một người đang có mặt tại quảng trường hôm nay.</p><span className="scroll-note">↓ KÉO XUỐNG ĐỂ KHÁM PHÁ</span></div>
      </section>

      <section className="square" aria-label="Quảng trường với Bác Hồ và người tham dự">
        <video className="scene-image" src={flagVideo} poster={sceneImage} autoPlay loop muted playsInline aria-label="Cờ Tổ quốc tung bay tại quảng trường" />
        <div className="sun" /><div className="skyline"><i /><i /><i /><i /><i /><i /><i /></div>
        <div className="monument"><div className="portrait">BÁC<br /><strong>HỒ</strong></div><div className="podium" /></div>
        <div className="speech"><span>“</span><p>Không có gì quý hơn<br /><b>độc lập, tự do.</b></p></div>
        <div className="crowd-label"><b>{participants.length}</b><span>người đang có mặt</span></div>
        <div className={`crowd-stage block-count-${formationBlocks.length}`}>
          {formationBlocks.map((block, blockIndex) => <div className="crowd-zone" key={blockIndex}>
            {block.participants.map((participant, index) => {
              const slot = block.formation[index]
              return <div className={`person ${participant.outfit}`} data-row={slot.row} key={participant.id} style={{ transform: `translate3d(calc(-50% + ${slot.x}px), ${slot.y}px, 0) scale(${slot.scale})`, '--slot-x': `${slot.x}px`, '--slot-y': `${slot.y}px`, '--slot-scale': slot.scale, '--slot-opacity': slot.opacity } as React.CSSProperties}><span className="name-tag">{participant.name}</span><div className="head" /><div className="body" /><div className="legs" /></div>
            })}
          </div>)}
        </div>
        <div className="ground-line" />
      </section>

      <footer className="control-bar"><div className="now-playing"><button className={`play-button ${isPlaying ? 'playing' : ''}`} onClick={toggleAudio} aria-label={isPlaying ? 'Tạm dừng' : 'Phát bài đọc'}>{isPlaying ? 'Ⅱ' : '▶'}</button><div><span className="mini-label">ĐANG PHÁT</span><b>Tuyên ngôn Độc lập · 02.09.1945</b></div><audio ref={audioRef} src={speechAudioUrl} onEnded={() => setIsPlaying(false)} /></div><div className="formation-controls"><label>YAW <output>{formationYaw}°</output><input type="range" min="-180" max="180" value={formationYaw} onChange={(event) => setFormationYaw(Number(event.target.value))} /></label><label>PITCH <output>{formationPitch}°</output><input type="range" min="-70" max="70" value={formationPitch} onChange={(event) => setFormationPitch(Number(event.target.value))} /></label></div><div className="comment-feed"><span className="feed-dot" /> <span><b>LIVE COMMENTS</b> · Hãy để lại lời chào trên TikTok</span></div><div className="crowd-actions"><button className="join-button" onClick={simulateComment} disabled={participants.length >= maxParticipants}>+ 1 comment</button><button className="join-button" onClick={() => addParticipants(10)} disabled={participants.length >= maxParticipants}>+ 10 người</button></div></footer>
    </main>
  )
}

export default App
