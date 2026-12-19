"""AWS Lambda + API Gateway integration reference adapter for GiftGuard AI.

Allows deploying the core GiftGuard AI matching, AI recommendation, and
privacy-isolated event APIs behind Amazon API Gateway with DynamoDB,
Amazon Cognito JWT authorizers, and Amazon Bedrock.
"""
import json
import os

from .ai_service import generate_gift_recommendations
from .matching import generate_secret_santa_pairs


def _response(status_code: int, body: dict) -> dict:
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "strict-origin-when-cross-origin",
        },
        "body": json.dumps(body),
    }


def lambda_handler(event: dict, context=None) -> dict:
    """Example AWS Lambda entrypoint routed by Amazon API Gateway HTTP API (v2)."""
    route_key = event.get("routeKey", "")
    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )
    groups = claims.get("cognito:groups", [])
    body = json.loads(event.get("body") or "{}")

    if route_key == "POST /api/ai/recommendations":
        budget = int(body.get("budget", 500))
        data = generate_gift_recommendations(
            budget=budget,
            wish_text=body.get("wish_text", ""),
            wish_category=body.get("wish_category", ""),
            preferences=body.get("preferences", ""),
            exclude_ids=body.get("exclude_ids", []),
            recipient_alias=body.get("recipient_alias"),
        )
        return _response(200, data)

    if route_key == "POST /api/organiser/match":
        if "Organisers" not in groups:
            return _response(403, {"error": "Organiser role required."})
        participant_ids = body.get("participant_ids", [])
        try:
            pairs = generate_secret_santa_pairs(participant_ids)
        except ValueError as exc:
            return _response(400, {"error": str(exc)})
        # Persist atomically into DynamoDB table os.environ["DYNAMODB_ASSIGNMENTS_TABLE"]
        return _response(
            200,
            {
                "table": os.environ.get("DYNAMODB_ASSIGNMENTS_TABLE", "GiftGuardAssignments"),
                "pairs_count": len(pairs),
            },
        )

    return _response(404, {"error": f"Route not implemented in Lambda adapter: {route_key}"})
