
from langgraph.graph import StateGraph, START, END

from app.agents.state import NexusAgentState
from app.agents.nodes import (
    query_router_node,
    retrieval_node,
    answer_generation_node,
    validation_node,
)


def build_nexus_graph():
    """
    Build the NEXUS AI multi-agent workflow.
    """

    workflow = StateGraph(NexusAgentState)

    # Register agents
    workflow.add_node("query_router", query_router_node)
    workflow.add_node("retrieval", retrieval_node)
    workflow.add_node("answer_generation", answer_generation_node)
    workflow.add_node("validation", validation_node)

    # Connect agents
    workflow.add_edge(START, "query_router")
    workflow.add_edge("query_router", "retrieval")
    workflow.add_edge("retrieval", "answer_generation")
    workflow.add_edge("answer_generation", "validation")
    workflow.add_edge("validation", END)

    # Compile workflow
    return workflow.compile()


nexus_graph = build_nexus_graph()
