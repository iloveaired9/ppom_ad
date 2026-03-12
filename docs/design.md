# Ppomppu Ad only - Technical Design Document

## 1. 개요 (Architecture Overview)
본 익스텐션은 크롬 브라우저의 전용 사이드패널(Side Panel)을 활용하여 뽐뿌 웹사이트의 광고 정보를 실시간으로 수집하고 시각화하는 구조를 가집니다.

## 2. 시스템 구성 요소 (Components)

### 2.1. Content Script (`content_script.js`)
- **역할**: 실제 웹페이지(DOM)에 접근하여 광고를 탐지하고 관리함.
- **주요 로직**:
  - `googleAdSelectors`, `kakaoAdSelectors` 등의 사전에 정의된 선택자를 사용하여 광고 요소를 식별.
  - `MutationObserver`를 사용하여 실시간으로 추가되는 광고 요소를 감지 (Lazy Loading 대응).
  - 감지된 광고 요소 위에 `::after` 가상 요소를 활용한 오버레이 레이블 및 `outline` 시각화.
  - 감지된 광고 통계 및 상세 정보를 익스텐션 내부 메시징을 통해 전송.

### 2.2. Side Panel (`sidepanel.html/js`)
- **역할**: 사용자에게 실시간 통계 및 감지된 리스트를 보여주는 메인 대시보드.
- **주요 로직**:
  - 컨텐츠 스크립트로부터 수집된 데이터를 받아 플랫폼별 카운트(Google, Kakao, Way2G, Naver, 기타)를 업데이트.
  - 감지된 태그 리스트를 렌더링하고, 항목 클릭 시 컨텐츠 스크립트에 '스크롤 및 강조' 명령을 전송.
  - "광고 가시화" 토글 스위치를 통해 페이지 내 오버레이 표시 여부를 제어.

### 2.3. Background Script (`background.js`)
- **역할**: 익스텐션 라이프사이클 관리 및 사이드바 제어.
- **주요 로직**:
  - 익스텐션 아이콘 클릭 시 사이드 패널이 열리도록 구성.
  - 컴포넌트 간 통신 중계 (필요 시).

## 3. 통신 흐름 (Communication Flow)

```mermaid
sequenceDiagram
    participant P as Ppomppu Page (DOM)
    participant C as Content Script
    participant S as Side Panel
    participant B as Background Script

    Note over C: MutationObserver starts
    P->>C: New Ad element loaded
    C->>C: Scan & Identify (Google/Kakao/etc)
    C->>S: sendStats (AD_STATS message)
    S->>S: Update Dashboard UI
    
    rect rgb(240, 240, 240)
    Note right of S: User Interaction
    S->>C: Scroll to Ad (SCROLL_TO_AD)
    C->>P: scrollIntoView & Pulse Animation
    end
```

## 4. 데이터 모델 (Data Model)

### AD_STATS Message Schema
```json
{
  "type": "AD_STATS",
  "total": 10,
  "google": 5,
  "kakao": 2,
  "way2g": 1,
  "naver": 1,
  "other": 1,
  "ads": [
    {
      "id": "google-0-1712345678",
      "label": "GPT Slot Name (300x250)",
      "type": "google"
    }
  ]
}
```

## 5. 디자인 가이드라인 (Design Principles)
- **최소 권한**: `activeTab`, `storage`, `sidePanel` 등 필요한 권한만 사용.
- **성능 최적화**: `MutationObserver` 실행 시 `throttledScan`을 사용하여 DOM 변화에 따른 과도한 연산 방지.
- **직관적 UI**: 플랫폼별 시각적 구분을 명확히 하기 위해 고유 색상(파랑/노랑/초록/보라 등) 사용.
