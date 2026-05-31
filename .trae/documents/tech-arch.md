## 1. 架构设计
```mermaid
graph TD
    subgraph "前端 (Client)"
        A["React 18 UI层"] --> B["Canvas渲染引擎"]
        A --> C["状态管理 (React Hooks)"]
        B --> D["吸附剂可视化"]
        C --> E["模拟计算模块"]
        E --> D
    end
    
    subgraph "后端 (Server)"
        F["Express 4 API层"] --> G["控制器 (Controllers)"]
        G --> H["服务层 (Services)"]
        H --> I["数据访问层"]
        I --> J["SQLite 数据库"]
    end
    
    A <-->|REST API| F
```

## 2. 技术描述
- 前端：React@18 + Vite@5 + TailwindCSS@3 + Canvas API
- 初始化工具：npm create vite@latest
- 后端：Node.js + Express@4 + better-sqlite3
- 数据库：SQLite (本地文件存储)
- 跨域：cors 中间件

## 3. 目录结构
```
project/
├── client/                 # 前端React应用
│   ├── src/
│   │   ├── components/    # UI组件
│   │   ├── hooks/         # 自定义Hooks
│   │   ├── utils/         # 模拟计算逻辑
│   │   └── App.jsx
│   └── package.json
├── server/                 # 后端Express应用
│   ├── controllers/       # API控制器
│   ├── services/          # 业务逻辑
│   ├── db/                # 数据库初始化
│   ├── routes/            # 路由定义
│   └── server.js
└── package.json
```

## 4. 路由定义
| 路由 | 方法 | 用途 |
|-------|------|---------|
| / | GET | 前端静态页面 |
| /api/snapshots | GET | 获取所有快照列表 |
| /api/snapshots | POST | 创建新快照 |
| /api/snapshots/:id | GET | 获取单个快照详情 |
| /api/snapshots/:id | DELETE | 删除指定快照 |

## 5. API 定义

### 5.1 数据类型定义
```typescript
interface Snapshot {
  id: number;
  timestamp: string;
  humidity: number;           // 0-100 (%)
  co2Concentration: number;   // 0-1000 (ppm)
  adsorptionCapacity: number; // 0-100 (%)
  activeSites: number;        // 0-100 (%)
  poreBlockage: number;       // 0-100 (%)
  ureaFormation: number;      // 累计生成量
  simulationTime: number;     // 模拟时长(秒)
}

interface SimulationState {
  isRunning: boolean;
  humidity: number;
  co2Concentration: number;
  time: number;
  metrics: {
    adsorptionCapacity: number;
    activeSites: number;
    poreBlockage: number;
    ureaFormation: number;
  };
}
```

### 5.2 API 请求/响应
```typescript
// POST /api/snapshots
// Request
{
  humidity: number;
  co2Concentration: number;
  adsorptionCapacity: number;
  activeSites: number;
  poreBlockage: number;
  ureaFormation: number;
  simulationTime: number;
}

// Response (201 Created)
{
  success: true;
  data: Snapshot;
}

// GET /api/snapshots
// Response (200 OK)
{
  success: true;
  data: Snapshot[];
}
```

## 6. 数据模型

### 6.1 ER图
```mermaid
erDiagram
    SNAPSHOTS {
        INTEGER id PK
        REAL humidity
        REAL co2_concentration
        REAL adsorption_capacity
        REAL active_sites
        REAL pore_blockage
        REAL urea_formation
        REAL simulation_time
        DATETIME created_at
    }
```

### 6.2 DDL 语句
```sql
CREATE TABLE IF NOT EXISTS snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  humidity REAL NOT NULL,
  co2_concentration REAL NOT NULL,
  adsorption_capacity REAL NOT NULL,
  active_sites REAL NOT NULL,
  pore_blockage REAL NOT NULL,
  urea_formation REAL NOT NULL,
  simulation_time REAL NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_snapshots_created_at 
ON snapshots(created_at DESC);
```

## 7. 模拟算法说明

### 7.1 尿素形成模型
```
尿素生成速率 = k1 × 湿度 × CO2浓度 × 剩余活性位点
k1 = 0.00001 (速率常数)
```

### 7.2 孔堵塞模型
```
孔堵塞速率 = k2 × 尿素生成量 × (1 - 当前堵塞率)
k2 = 0.0005 (速率常数)
```

### 7.3 吸附容量计算
```
吸附容量 = 初始容量 × (1 - 失活率)
失活率 = 0.6 × 位点失活率 + 0.4 × 孔堵塞率
位点失活率 = 1 - 剩余活性位点/初始位点
```
