import { describe, it, expect } from 'vitest';
import {
  percentile, calculateDegreeCentrality, calculateBetweennessCentrality, calculateClosenessCentrality,
  calculateEigenvectorCentrality, analyzeStructuralRoles, calculateSocialNetworkMetrics,
} from '../../src/data/social-network-analysis.js';

describe('percentile', () => {
  it('returns the min/max for the 0th/100th percentile', () => {
    expect(percentile([3, 1, 2], 0)).toBe(1);
    expect(percentile([3, 1, 2], 100)).toBe(3);
  });

  it('interpolates between values for an in-between percentile', () => {
    expect(percentile([1, 2, 3, 4], 50)).toBeCloseTo(2.5);
  });
});

function buildAdjacencyList(nodeIds, edges) {
  const adjacencyList = new Map();
  nodeIds.forEach((id) => adjacencyList.set(id, new Set()));
  edges.forEach(([a, b]) => {
    adjacencyList.get(a).add(b);
    adjacencyList.get(b).add(a);
  });
  return adjacencyList;
}

function buildAdjacencyMatrix(nodeIds, edges) {
  const n = nodeIds.length;
  const index = new Map(nodeIds.map((id, i) => [id, i]));
  const matrix = Array(n).fill(null).map(() => Array(n).fill(0));
  edges.forEach(([a, b]) => {
    matrix[index.get(a)][index.get(b)] = 1;
    matrix[index.get(b)][index.get(a)] = 1;
  });
  return matrix;
}

describe('calculateDegreeCentrality', () => {
  it('normalizes degree by (n-1) for a star graph', () => {
    // center connected to all 3 others; others connected only to center
    const nodeIds = ['c', 'a', 'b', 'd'];
    const adjacencyList = buildAdjacencyList(nodeIds, [['c', 'a'], ['c', 'b'], ['c', 'd']]);
    const result = calculateDegreeCentrality(nodeIds, adjacencyList);
    expect(result.c).toBe(1); // connected to all other 3 of 3 possible
    expect(result.a).toBeCloseTo(1 / 3);
  });
});

describe('calculateBetweennessCentrality', () => {
  it('gives the bridge node in a path graph the highest betweenness', () => {
    // a - b - c: b is the only path between a and c
    const nodeIds = ['a', 'b', 'c'];
    const adjacencyList = buildAdjacencyList(nodeIds, [['a', 'b'], ['b', 'c']]);
    const result = calculateBetweennessCentrality(nodeIds, adjacencyList);
    expect(result.b).toBeGreaterThan(result.a);
    expect(result.b).toBeGreaterThan(result.c);
  });

  it('gives every node 0 betweenness in a fully-connected triangle', () => {
    const nodeIds = ['a', 'b', 'c'];
    const adjacencyList = buildAdjacencyList(nodeIds, [['a', 'b'], ['b', 'c'], ['a', 'c']]);
    const result = calculateBetweennessCentrality(nodeIds, adjacencyList);
    expect(result.a).toBe(0);
    expect(result.b).toBe(0);
    expect(result.c).toBe(0);
  });
});

describe('calculateClosenessCentrality', () => {
  it('gives the center of a star graph the highest closeness', () => {
    const nodeIds = ['c', 'a', 'b', 'd'];
    const matrix = buildAdjacencyMatrix(nodeIds, [['c', 'a'], ['c', 'b'], ['c', 'd']]);
    const result = calculateClosenessCentrality(nodeIds, matrix);
    expect(result.c).toBeGreaterThan(result.a);
  });

  it('returns 0 for a completely isolated node', () => {
    const nodeIds = ['a', 'b', 'isolated'];
    const matrix = buildAdjacencyMatrix(nodeIds, [['a', 'b']]);
    const result = calculateClosenessCentrality(nodeIds, matrix);
    expect(result.isolated).toBe(0);
  });
});

describe('calculateEigenvectorCentrality', () => {
  it('gives the hub of a star graph the highest eigenvector centrality', () => {
    const nodeIds = ['c', 'a', 'b', 'd'];
    const matrix = buildAdjacencyMatrix(nodeIds, [['c', 'a'], ['c', 'b'], ['c', 'd']]);
    const result = calculateEigenvectorCentrality(nodeIds, matrix);
    expect(result.c).toBeGreaterThan(result.a);
    expect(result.c).toBeGreaterThan(result.b);
    expect(result.c).toBeGreaterThan(result.d);
  });

  it('produces equal centrality for every node in a symmetric triangle', () => {
    const nodeIds = ['a', 'b', 'c'];
    const matrix = buildAdjacencyMatrix(nodeIds, [['a', 'b'], ['b', 'c'], ['a', 'c']]);
    const result = calculateEigenvectorCentrality(nodeIds, matrix);
    expect(result.a).toBeCloseTo(result.b, 5);
    expect(result.b).toBeCloseTo(result.c, 5);
  });
});

describe('analyzeStructuralRoles', () => {
  it('classifies the hub of a star graph as popular or bridge', () => {
    const nodeIds = ['c', 'a', 'b', 'd', 'e'];
    const degree = { c: 1, a: 0.25, b: 0.25, d: 0.25, e: 0 };
    const betweenness = { c: 1, a: 0, b: 0, d: 0, e: 0 };
    const closeness = { c: 1, a: 0.5, b: 0.5, d: 0.5, e: 0 };
    const eigenvector = { c: 1, a: 0.3, b: 0.3, d: 0.3, e: 0 };
    const roles = analyzeStructuralRoles(nodeIds, degree, betweenness, closeness, eigenvector);
    expect(['bridge', 'popular']).toContain(roles.c);
  });

  it('classifies a node with the lowest degree as isolated', () => {
    const nodeIds = ['a', 'b', 'c', 'd'];
    const degree = { a: 0.1, b: 0.9, c: 0.8, d: 0.7 };
    const betweenness = { a: 0, b: 0.5, c: 0.2, d: 0.1 };
    const closeness = { a: 0.1, b: 0.9, c: 0.8, d: 0.7 };
    const eigenvector = { a: 0.05, b: 0.9, c: 0.8, d: 0.7 };
    const roles = analyzeStructuralRoles(nodeIds, degree, betweenness, closeness, eigenvector);
    expect(roles.a).toBe('isolated');
  });
});

describe('calculateSocialNetworkMetrics', () => {
  it('returns all 5 metric maps for a simple triangle network', () => {
    const nodes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const links = [{ source: 'a', target: 'b' }, { source: 'b', target: 'c' }, { source: 'a', target: 'c' }];
    const result = calculateSocialNetworkMetrics(nodes, links);
    expect(Object.keys(result)).toEqual([
      'degreeCentrality', 'betweennessCentrality', 'closenessCentrality', 'eigenvectorCentrality', 'structuralRoles',
    ]);
    expect(result.degreeCentrality.a).toBe(1);
  });

  it('ignores links that reference unknown node ids', () => {
    const nodes = [{ id: 'a' }, { id: 'b' }];
    const links = [{ source: 'a', target: 'unknown' }];
    const result = calculateSocialNetworkMetrics(nodes, links);
    expect(result.degreeCentrality.a).toBe(0);
    expect(result.degreeCentrality.b).toBe(0);
  });
});
