"""Confidential Secret Santa Matching Engine.

Uses a cryptographically secure Fisher-Yates shuffle to form a single
Hamiltonian cycle (giver[i] -> giver[(i+1) % n]).
Properties guaranteed for n >= 2:
  - No participant is ever assigned to themselves.
  - Every participant gives exactly one gift and receives exactly one gift.
  - Zero duplicate assignments.
  - For n >= 3, no mutual 2-person loops exist either.
"""
import secrets


def generate_secret_santa_pairs(participant_ids: list[int]) -> list[tuple[int, int]]:
    unique_ids = list(dict.fromkeys(participant_ids))
    n = len(unique_ids)
    if n < 2:
        raise ValueError("At least 2 registered participants are required to generate matches.")

    rng = secrets.SystemRandom()
    shuffled = unique_ids[:]
    for i in range(n - 1, 0, -1):
        j = rng.randint(0, i)
        shuffled[i], shuffled[j] = shuffled[j], shuffled[i]

    pairs = [(shuffled[i], shuffled[(i + 1) % n]) for i in range(n)]
    assert verify_assignments(unique_ids, pairs), "Matching invariant check failed"
    return pairs


def verify_assignments(participant_ids: list[int], pairs: list[tuple[int, int]]) -> bool:
    expected = set(participant_ids)
    if len(pairs) != len(expected):
        return False
    givers = set()
    receivers = set()
    for giver, receiver in pairs:
        if giver == receiver:
            return False
        if giver in givers or receiver in receivers:
            return False
        givers.add(giver)
        receivers.add(receiver)
    return givers == expected and receivers == expected
