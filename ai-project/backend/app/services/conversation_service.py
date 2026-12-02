
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.conversation import Conversation
from app.models.message import Message


def create_conversation(
    db: Session,
    user_id: UUID,
    company_id: UUID,
    title: str = "New Conversation",
) -> Conversation:
    conversation = Conversation(
        user_id=user_id,
        company_id=company_id,
        title=title.strip(),
    )

    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return conversation


def list_conversations(
    db: Session,
    user_id: UUID,
    company_id: UUID,
) -> list[Conversation]:

    statement = (
        select(Conversation)
        .where(
            Conversation.user_id == user_id,
            Conversation.company_id == company_id,
        )
        .order_by(Conversation.created_at.desc())
    )

    return list(db.scalars(statement).all())


def get_conversation(
    db: Session,
    conversation_id: UUID,
    user_id: UUID,
    company_id: UUID,
) -> Conversation | None:

    statement = (
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id,
            Conversation.company_id == company_id,
        )
    )

    return db.scalar(statement)


def delete_conversation(
    db: Session,
    conversation_id: UUID,
    user_id: UUID,
    company_id: UUID,
) -> bool:

    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id,
            Conversation.company_id == company_id,
        )
    )

    if conversation is None:
        return False

    db.delete(conversation)
    db.commit()

    return True


def save_message(
    db: Session,
    conversation_id: UUID,
    role: str,
    content: str,
) -> Message:

    if role not in {"user", "assistant"}:
        raise ValueError("Invalid message role")

    message = Message(
        conversation_id=conversation_id,
        role=role,
        content=content,
    )

    db.add(message)
    db.commit()
    db.refresh(message)

    return message

def get_recent_messages(
    db: Session,
    conversation_id: UUID,
    limit: int = 10,
) -> list[Message]:
    statement = (
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.desc())
        .limit(limit)
    )

    messages = list(db.scalars(statement).all())

    # Return messages in chronological order.
    return list(reversed(messages))


def save_chat_exchange(
    db: Session,
    conversation_id: UUID,
    question: str,
    answer: str,
) -> tuple[Message, Message]:
    user_message = Message(
        conversation_id=conversation_id,
        role="user",
        content=question,
    )

    assistant_message = Message(
        conversation_id=conversation_id,
        role="assistant",
        content=answer,
    )

    try:
        db.add_all([user_message, assistant_message])
        db.commit()

        db.refresh(user_message)
        db.refresh(assistant_message)

        return user_message, assistant_message

    except Exception:
        db.rollback()
        raise
