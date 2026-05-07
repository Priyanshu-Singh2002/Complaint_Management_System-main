"""
In-memory complaint queues using a priority heap, FIFO deque, dict lookup,
and a stack for recent status-change history. Rebuild from DB when needed
so manual status updates stay consistent.
"""
from __future__ import annotations

import heapq
from collections import deque
from datetime import datetime
from typing import Any


# Priority values for heapq (lower = served first)
PRIORITY_VALUE = {"High": 1, "Medium": 2, "Low": 3}


class QueueManager:
    """
    - Priority queue (heapq) for High-priority pending complaints
    - FIFO deque for Medium/Low pending complaints
    - Dict for O(1) membership check while items are queued
    - Stack (list) for global activity history (newest at end; view with reversed)
    """

    def __init__(self) -> None:
        self._heap: list[tuple[int, datetime, int]] = []
        self._normal: deque[int] = deque()
        self._in_queue: dict[int, bool] = {}
        self._history: list[dict[str, Any]] = []

    def clear(self) -> None:
        self._heap.clear()
        self._normal.clear()
        self._in_queue.clear()

    def enqueue_pending(self, complaint_id: int, priority: str, created_at: datetime) -> None:
        """Register a pending complaint in the appropriate queue."""
        if complaint_id in self._in_queue:
            return
        pv = PRIORITY_VALUE.get(priority, 2)
        if pv == 1:  # High
            heapq.heappush(self._heap, (pv, created_at, complaint_id))
        else:
            self._normal.append(complaint_id)
        self._in_queue[complaint_id] = True

    def dequeue_next(self) -> int | None:
        """
        Admin processing order: priority queue first, then normal FIFO.
        Returns complaint id or None.
        """
        if self._heap:
            _, _, cid = heapq.heappop(self._heap)
            self._in_queue.pop(cid, None)
            return cid
        if self._normal:
            cid = self._normal.popleft()
            self._in_queue.pop(cid, None)
            return cid
        return None

    def push_history(
        self,
        *,
        complaint_id: int,
        action: str,
        detail: str | None = None,
        user_id: int | None = None,
    ) -> None:
        """Record an event on the history stack."""
        self._history.append(
            {
                "ts": datetime.utcnow(),
                "complaint_id": complaint_id,
                "action": action,
                "detail": detail,
                "user_id": user_id,
            }
        )
        # Cap size so memory stays bounded in long-running processes
        if len(self._history) > 500:
            self._history = self._history[-250:]

    def recent_history(self, limit: int = 50) -> list[dict[str, Any]]:
        """Most recent events last; return newest-first for display."""
        return list(reversed(self._history[-limit:]))

    def rebuild_from_pending(self, complaints: list) -> None:
        """
        Rebuild queues from ORM Complaint rows that are Pending.
        `complaints` should be iterable of Complaint with id, priority, created_at.
        """
        self.clear()
        high: list[tuple[int, datetime, int]] = []
        normal_ids: list[int] = []
        for c in complaints:
            pv = PRIORITY_VALUE.get(c.priority, 2)
            if pv == 1:
                high.append((pv, c.created_at, c.id))
            else:
                normal_ids.append((c.created_at, c.id))
        normal_ids.sort(key=lambda x: x[0])
        heapq.heapify(high)
        self._heap = high
        self._normal = deque(cid for _, cid in normal_ids)
        self._in_queue = {cid: True for cid in self._normal}
        self._in_queue.update({t[2]: True for t in self._heap})

