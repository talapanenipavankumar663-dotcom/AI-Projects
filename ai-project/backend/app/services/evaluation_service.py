
import json
import re
from typing import Any


# ============================================================
# 1. RETRIEVAL RELEVANCE
# ============================================================

def evaluate_retrieval_relevance(
    retrieved_chunks: list[dict[str, Any]],
) -> dict[str, Any]:

    if not retrieved_chunks:
        return {
            "score": 0.0,
            "status": "failed",
            "retrieved_count": 0,
            "average_similarity": 0.0,
            "relevant_count": 0,
            "feedback": "No document chunks were retrieved.",
        }

    scores = []

    for chunk in retrieved_chunks:
        score = float(chunk.get("similarity_score", 0.0))
        scores.append(max(0.0, min(1.0, score)))

    average = sum(scores) / len(scores)
    relevant_count = sum(score >= 0.30 for score in scores)

    if average >= 0.60:
        status = "excellent"
        feedback = "Retrieved chunks have strong semantic similarity."
    elif average >= 0.40:
        status = "good"
        feedback = "Retrieved chunks have reasonable semantic similarity."
    elif average >= 0.25:
        status = "moderate"
        feedback = "Retrieved chunks have moderate semantic similarity."
    else:
        status = "poor"
        feedback = "Retrieved chunks have weak semantic similarity."

    return {
        "score": round(average * 100, 2),
        "status": status,
        "retrieved_count": len(scores),
        "average_similarity": round(average, 4),
        "relevant_count": relevant_count,
        "feedback": feedback,
    }


# ============================================================
# 2. ANSWER RELEVANCE
# ============================================================

def evaluate_answer_relevance(
    question: str,
    answer: str,
) -> dict[str, Any]:

    from app.services.embedding_service import generate_single_embedding

    if not question.strip() or not answer.strip():
        return {
            "score": 0.0,
            "status": "failed",
            "feedback": "Question or answer is empty.",
        }

    question_embedding = generate_single_embedding(question)
    answer_embedding = generate_single_embedding(answer)

    similarity = sum(
        q * a for q, a in zip(question_embedding, answer_embedding)
    )

    score = max(0.0, min(1.0, similarity))

    if score >= 0.70:
        status = "excellent"
        feedback = "The answer is highly relevant to the question."
    elif score >= 0.50:
        status = "good"
        feedback = "The answer is reasonably relevant to the question."
    elif score >= 0.30:
        status = "moderate"
        feedback = "The answer has limited relevance to the question."
    else:
        status = "poor"
        feedback = "The answer may not address the question adequately."

    return {
        "score": round(score * 100, 2),
        "status": status,
        "feedback": feedback,
    }


# ============================================================
# 3. TEXT NORMALIZATION
# ============================================================

def _normalize_evidence(text: str) -> str:
    """Normalize text for reliable evidence comparison."""

    text = text.lower().strip()
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"[^\w\s]", "", text)

    return text


# ============================================================
# 4. JSON EXTRACTION
# ============================================================

def _extract_json(response: str) -> dict[str, Any]:
    """Extract and parse a JSON object from an LLM response."""

    cleaned = re.sub(
        r"```(?:json)?\s*|\s*```",
        "",
        response,
        flags=re.IGNORECASE,
    ).strip()

    start = cleaned.find("{")
    end = cleaned.rfind("}")

    if start == -1 or end == -1 or end < start:
        raise ValueError("No JSON object found in evaluator response.")

    result = json.loads(cleaned[start:end + 1])

    if not isinstance(result, dict):
        raise ValueError("Evaluator response must be a JSON object.")

    return result


# ============================================================
# 5. EVIDENCE VERIFICATION
# ============================================================

def _verify_evidence(
    evidence: list[str],
    context: str,
) -> list[str]:
    """
    Keep only evidence quotations that actually occur
    in the supplied document context.
    """

    normalized_context = _normalize_evidence(context)
    verified = []

    for entry in evidence:

        if not isinstance(entry, str) or not entry.strip():
            continue

        normalized_entry = _normalize_evidence(entry)

        if normalized_entry and normalized_entry in normalized_context:
            verified.append(entry)

    return verified


# ============================================================
# 6. SECOND-PASS CLAIM VERIFICATION
# ============================================================

def _recheck_claim(
    claim: str,
    context: str,
) -> dict[str, Any] | None:
    """
    Re-evaluate a claim when the first evaluation did not
    provide a verifiable supporting quotation.

    A supported verdict is accepted only when its evidence
    can be found in the original context.
    """

    from app.services.llm_service import generate_llm_response

    prompt = f"""
You are performing a second-pass verification of one
factual claim in an enterprise RAG evaluation.

Your task is to determine whether the claim is supported
by the supplied context.

CONTEXT:
{context}

CLAIM:
{claim}

RULES:

1. Use only the supplied context.
2. Accept clear paraphrases and equivalent wording.
3. Check whether the context supports the complete meaning
   of the claim, not merely whether keywords appear.
4. If the context explicitly lists items, recognize a
   correct summary of that list.
5. If a claim says there are two types and the context
   explicitly identifies those two types, that claim
   is supported.
6. Evidence must be copied exactly from the context.
7. Never invent or rewrite evidence quotations.
8. If only some details are supported, use
   partially_supported.
9. If the claim is not supported, use unsupported.
10. Do not use outside knowledge.

Return ONLY valid JSON:

{{
    "verdict": "supported",
    "evidence": [
        "Exact quotation copied from the context"
    ],
    "explanation": "Brief reason for the verdict"
}}

Allowed verdicts:
supported
partially_supported
unsupported
"""

    try:
        response = generate_llm_response(prompt)
        result = _extract_json(response)

        verdict = result.get("verdict")
        evidence = result.get("evidence", [])
        explanation = result.get("explanation", "")

        if verdict not in {
            "supported",
            "partially_supported",
            "unsupported",
        }:
            return None

        if not isinstance(evidence, list):
            return None

        if not all(isinstance(item, str) for item in evidence):
            return None

        verified_evidence = _verify_evidence(evidence, context)

        # A supported or partially supported claim must
        # have at least one verifiable evidence quotation.
        if verdict in {"supported", "partially_supported"}:
            if not verified_evidence:
                return None

        return {
            "verdict": verdict,
            "evidence": verified_evidence,
            "explanation": str(explanation),
        }

    except Exception:
        # If the second pass fails, the original claim
        # will remain unsupported rather than being guessed.
        return None


# ============================================================
# 7. FAITHFULNESS EVALUATION
# ============================================================

def evaluate_faithfulness(
    context: str,
    answer: str,
) -> dict[str, Any]:

    from app.services.llm_service import generate_llm_response

    if not context.strip() or not answer.strip():
        return {
            "score": 0.0,
            "status": "failed",
            "faithfulness": False,
            "feedback": "Context or answer is empty.",
            "claims": [],
            "claim_summary": {
                "total": 0,
                "supported": 0,
                "partially_supported": 0,
                "unsupported": 0,
            },
        }

    prompt = f"""
You are an expert evaluator for an enterprise
Retrieval-Augmented Generation (RAG) system.

Evaluate whether every factual claim in the ANSWER
is supported by the supplied CONTEXT.

CONTEXT:
{context}

ANSWER:
{answer}

IMPORTANT EVALUATION RULES:

1. Evaluate every factual claim independently.

2. Use ONLY the supplied context.
   Do not use outside knowledge.

3. Accept reasonable paraphrases and equivalent wording.

4. Do not confuse missing exact wording with missing evidence.

5. If the context explicitly lists information,
   recognize equivalent summaries of that information.

6. Example:
   Context: The document lists Text Files and Binary Files
   as the two types of files.

   Claim: There are two main types of files:
   Text Files and Binary Files.

   Correct verdict: supported.

7. Do not mark a directly supported claim as unsupported
   merely because its wording differs from the context.

8. Split compound claims into smaller independently
   verifiable claims wherever practical.

9. Evidence must be copied exactly from the context.

10. Never invent evidence or quotations.

11. A claim with no supporting evidence must be unsupported.

12. A claim with only some factual details supported
    must be partially_supported.

13. If the answer contains no factual claims,
    return an empty claims list.

14. Every supported or partially supported claim must
    include at least one exact supporting quotation.

Return ONLY valid JSON:

{{
    "claims": [
        {{
            "claim": "One factual claim",
            "verdict": "supported",
            "evidence": [
                "Exact supporting quotation from context"
            ],
            "explanation": "Why the evidence supports the claim"
        }}
    ],
    "feedback": "Brief overall evaluation"
}}

Allowed verdicts:
- supported
- partially_supported
- unsupported

Do not return a score.
The application calculates the score.
"""

    response = generate_llm_response(prompt)

    try:
        result = _extract_json(response)

        raw_claims = result.get("claims")

        if not isinstance(raw_claims, list):
            raise ValueError("The claims field must be a JSON list.")

        evaluated_claims = []

        supported_count = 0
        partial_count = 0
        unsupported_count = 0

        for item in raw_claims:

            if not isinstance(item, dict):
                raise ValueError("Every claim must be a JSON object.")

            claim = item.get("claim")
            verdict = item.get("verdict")
            evidence = item.get("evidence", [])
            explanation = item.get("explanation", "")

            if not isinstance(claim, str) or not claim.strip():
                raise ValueError("Every claim must contain valid text.")

            if verdict not in {
                "supported",
                "partially_supported",
                "unsupported",
            }:
                raise ValueError(f"Invalid claim verdict: {verdict}")

            if not isinstance(evidence, list) or not all(
                isinstance(entry, str) for entry in evidence
            ):
                raise ValueError("Claim evidence must be a list of strings.")

            # First-pass evidence verification.
            verified_evidence = _verify_evidence(
                evidence,
                context,
            )

            final_verdict = verdict
            final_explanation = str(explanation)

            # ------------------------------------------------
            # IMPORTANT FIX:
            # If the first pass has no verifiable evidence,
            # ask the LLM to independently recheck the claim.
            # ------------------------------------------------

            if not verified_evidence:

                second_pass = _recheck_claim(
                    claim,
                    context,
                )

                if second_pass is not None:

                    final_verdict = second_pass["verdict"]
                    verified_evidence = second_pass["evidence"]

                    if second_pass["explanation"]:
                        final_explanation = second_pass["explanation"]

                else:
                    # Never accept an unsupported claim as
                    # supported without verified evidence.
                    final_verdict = "unsupported"

            # Final safety check.
            if (
                final_verdict in {"supported", "partially_supported"}
                and not verified_evidence
            ):
                final_verdict = "unsupported"

            if final_verdict == "supported":
                supported_count += 1

            elif final_verdict == "partially_supported":
                partial_count += 1

            else:
                unsupported_count += 1

            evaluated_claims.append({
                "claim": claim,
                "verdict": final_verdict,
                "evidence": verified_evidence,
                "explanation": final_explanation,
            })

        total_claims = len(evaluated_claims)

        if total_claims == 0:

            score = 100.0
            faithfulness = True

            feedback = (
                "No factual claims were identified in the answer."
            )

        else:

            score = (
                (
                    supported_count
                    + partial_count * 0.5
                )
                / total_claims
            ) * 100

            # Faithful means every claim is fully supported.
            faithfulness = (
                unsupported_count == 0
                and partial_count == 0
            )

            feedback = str(
                result.get(
                    "feedback",
                    "Faithfulness was evaluated claim by claim.",
                )
            )

        if score >= 80:
            status = "excellent"

        elif score >= 50:
            status = "moderate"

        else:
            status = "poor"

        return {
            "score": round(score, 2),
            "status": status,
            "faithfulness": faithfulness,
            "feedback": feedback,
            "claims": evaluated_claims,
            "claim_summary": {
                "total": total_claims,
                "supported": supported_count,
                "partially_supported": partial_count,
                "unsupported": unsupported_count,
            },
        }

    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as exc:

        raise RuntimeError(
            f"Faithfulness evaluation returned invalid data: {exc}"
        ) from exc


# ============================================================
# 8. COMPLETE RAG EVALUATION
# ============================================================

def evaluate_rag_response(
    question: str,
    answer: str,
    context: str,
    retrieved_chunks: list[dict[str, Any]],
) -> dict[str, Any]:

    retrieval_result = evaluate_retrieval_relevance(
        retrieved_chunks
    )

    relevance_result = evaluate_answer_relevance(
        question,
        answer,
    )

    faithfulness_result = evaluate_faithfulness(
        context,
        answer,
    )

    metrics = [
        retrieval_result,
        relevance_result,
        faithfulness_result,
    ]

    if any(metric["status"] == "failed" for metric in metrics):

        overall_score = None
        overall_status = "incomplete"

    else:

        overall_score = round(
            sum(metric["score"] for metric in metrics) / len(metrics),
            2,
        )

        if overall_score >= 80:
            overall_status = "excellent"

        elif overall_score >= 60:
            overall_status = "good"

        elif overall_score >= 40:
            overall_status = "moderate"

        else:
            overall_status = "poor"

    return {
        "overall_score": overall_score,
        "overall_status": overall_status,
        "retrieval_relevance": retrieval_result,
        "answer_relevance": relevance_result,
        "faithfulness": faithfulness_result,
    }
