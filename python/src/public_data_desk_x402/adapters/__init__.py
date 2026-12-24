"""Framework adapters. Each module imports its framework lazily."""

from .crewai import get_crewai_tools
from .langchain import get_langchain_tools
from .openai_agents import get_openai_agent_tools

__all__ = ["get_crewai_tools", "get_langchain_tools", "get_openai_agent_tools"]
