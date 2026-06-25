// 교우관계지도 소시오그램의 사회관계망분석(SNA) 알고리즘. teacher/t-relationship.js가 갖고
// 있던 로직을 그대로 옮긴 것이다(진행 상태 console.log만 제거 — 기능에 영향 없음). 완전히
// 순수한 그래프 계산이라 전역 의존성이 없다.

export function percentile(arr, p) {
  const sorted = [...arr].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index % 1;

  if (upper >= sorted.length) return sorted[sorted.length - 1];
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

// 연결중심성(Degree Centrality) — 노드별 연결 수를 (전체-1)로 정규화.
export function calculateDegreeCentrality(nodeIds, adjacencyList) {
  const centrality = {};
  const maxDegree = nodeIds.length - 1;

  nodeIds.forEach((nodeId) => {
    const degree = adjacencyList.get(nodeId).size;
    centrality[nodeId] = degree / maxDegree;
  });

  return centrality;
}

// 매개중심성(Betweenness Centrality) — Brandes 알고리즘(BFS 기반, 무가중치 그래프).
export function calculateBetweennessCentrality(nodeIds, adjacencyList) {
  const centrality = {};
  nodeIds.forEach((id) => { centrality[id] = 0; });

  nodeIds.forEach((source) => {
    const stack = [];
    const predecessors = new Map();
    const sigma = new Map();
    const distance = new Map();
    const delta = new Map();

    nodeIds.forEach((id) => {
      predecessors.set(id, []);
      sigma.set(id, 0);
      distance.set(id, -1);
      delta.set(id, 0);
    });

    sigma.set(source, 1);
    distance.set(source, 0);

    const queue = [source];

    while (queue.length > 0) {
      const v = queue.shift();
      stack.push(v);

      adjacencyList.get(v).forEach((w) => {
        if (distance.get(w) < 0) {
          queue.push(w);
          distance.set(w, distance.get(v) + 1);
        }

        if (distance.get(w) === distance.get(v) + 1) {
          sigma.set(w, sigma.get(w) + sigma.get(v));
          predecessors.get(w).push(v);
        }
      });
    }

    while (stack.length > 0) {
      const w = stack.pop();
      predecessors.get(w).forEach((v) => {
        delta.set(v, delta.get(v) + (sigma.get(v) / sigma.get(w)) * (1 + delta.get(w)));
      });

      if (w !== source) {
        centrality[w] += delta.get(w);
      }
    }
  });

  const normalizationFactor = ((nodeIds.length - 1) * (nodeIds.length - 2)) / 2;
  nodeIds.forEach((id) => {
    centrality[id] = centrality[id] / normalizationFactor;
  });

  return centrality;
}

// 근접중심성(Closeness Centrality) — Floyd-Warshall로 전체 쌍 최단거리 계산.
export function calculateClosenessCentrality(nodeIds, adjacencyMatrix) {
  const centrality = {};
  const n = nodeIds.length;

  const distances = Array(n).fill(null).map(() => Array(n).fill(Infinity));

  for (let i = 0; i < n; i++) {
    distances[i][i] = 0;
    for (let j = 0; j < n; j++) {
      if (adjacencyMatrix[i][j] === 1) {
        distances[i][j] = 1;
      }
    }
  }

  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (distances[i][k] + distances[k][j] < distances[i][j]) {
          distances[i][j] = distances[i][k] + distances[k][j];
        }
      }
    }
  }

  nodeIds.forEach((nodeId, i) => {
    let totalDistance = 0;
    let reachableNodes = 0;

    for (let j = 0; j < n; j++) {
      if (i !== j && distances[i][j] !== Infinity) {
        totalDistance += distances[i][j];
        reachableNodes++;
      }
    }

    centrality[nodeId] = reachableNodes > 0 ? reachableNodes / totalDistance : 0;
  });

  return centrality;
}

// 고유벡터 중심성(Eigenvector Centrality) — Power Iteration(최대 100회, 허용오차 1e-6).
export function calculateEigenvectorCentrality(nodeIds, adjacencyMatrix) {
  const n = nodeIds.length;
  const centrality = {};

  let vector = Array(n).fill(1);
  const maxIterations = 100;
  const tolerance = 1e-6;

  for (let iter = 0; iter < maxIterations; iter++) {
    const newVector = Array(n).fill(0);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        newVector[i] += adjacencyMatrix[i][j] * vector[j];
      }
    }

    const norm = Math.sqrt(newVector.reduce((sum, val) => sum + val * val, 0));
    if (norm > 0) {
      for (let i = 0; i < n; i++) {
        newVector[i] /= norm;
      }
    }

    let converged = true;
    for (let i = 0; i < n; i++) {
      if (Math.abs(newVector[i] - vector[i]) > tolerance) {
        converged = false;
        break;
      }
    }

    vector = newVector;

    if (converged) {
      break;
    }
  }

  nodeIds.forEach((nodeId, i) => {
    centrality[nodeId] = vector[i];
  });

  return centrality;
}

// 구조적 역할 분류: bridge/popular/broker/connector/isolated/regular (4개 중심성 지표의
// 상위/하위 25% 백분위 기준).
export function analyzeStructuralRoles(nodeIds, degree, betweenness, closeness, eigenvector) {
  const roles = {};

  const degreeValues = Object.values(degree);
  const betweennessValues = Object.values(betweenness);
  const closenessValues = Object.values(closeness);
  const eigenvectorValues = Object.values(eigenvector);

  const degreeThreshold = percentile(degreeValues, 75);
  const betweennessThreshold = percentile(betweennessValues, 75);
  const closenessThreshold = percentile(closenessValues, 75);
  const eigenvectorThreshold = percentile(eigenvectorValues, 75);

  nodeIds.forEach((nodeId) => {
    const isDegreeHigh = degree[nodeId] >= degreeThreshold;
    const isBetweennessHigh = betweenness[nodeId] >= betweennessThreshold;
    const isClosenessHigh = closeness[nodeId] >= closenessThreshold;
    const isEigenvectorHigh = eigenvector[nodeId] >= eigenvectorThreshold;

    if (isBetweennessHigh && isDegreeHigh) {
      roles[nodeId] = 'bridge';
    } else if (isEigenvectorHigh && isDegreeHigh) {
      roles[nodeId] = 'popular';
    } else if (isBetweennessHigh) {
      roles[nodeId] = 'broker';
    } else if (isClosenessHigh) {
      roles[nodeId] = 'connector';
    } else if (degree[nodeId] < percentile(degreeValues, 25)) {
      roles[nodeId] = 'isolated';
    } else {
      roles[nodeId] = 'regular';
    }
  });

  return roles;
}

// nodes: [{id}], links: [{source, target}] — 양방향 무가중치 그래프로 취급.
export function calculateSocialNetworkMetrics(nodes, links) {
  const nodeCount = nodes.length;
  const nodeIds = nodes.map((n) => n.id);
  const nodeIndexMap = new Map();
  nodeIds.forEach((id, index) => nodeIndexMap.set(id, index));

  const adjacencyMatrix = Array(nodeCount).fill(null).map(() => Array(nodeCount).fill(0));
  const adjacencyList = new Map();

  nodeIds.forEach((id) => adjacencyList.set(id, new Set()));

  links.forEach((link) => {
    const sourceIndex = nodeIndexMap.get(link.source);
    const targetIndex = nodeIndexMap.get(link.target);

    if (sourceIndex !== undefined && targetIndex !== undefined) {
      adjacencyMatrix[sourceIndex][targetIndex] = 1;
      adjacencyMatrix[targetIndex][sourceIndex] = 1;

      adjacencyList.get(link.source).add(link.target);
      adjacencyList.get(link.target).add(link.source);
    }
  });

  const degreeCentrality = calculateDegreeCentrality(nodeIds, adjacencyList);
  const betweennessCentrality = calculateBetweennessCentrality(nodeIds, adjacencyList);
  const closenessCentrality = calculateClosenessCentrality(nodeIds, adjacencyMatrix);
  const eigenvectorCentrality = calculateEigenvectorCentrality(nodeIds, adjacencyMatrix);
  const structuralRoles = analyzeStructuralRoles(
    nodeIds, degreeCentrality, betweennessCentrality, closenessCentrality, eigenvectorCentrality,
  );

  return {
    degreeCentrality,
    betweennessCentrality,
    closenessCentrality,
    eigenvectorCentrality,
    structuralRoles,
  };
}
