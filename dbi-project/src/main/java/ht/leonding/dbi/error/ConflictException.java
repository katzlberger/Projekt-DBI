package ht.leonding.dbi.error;

public final class ConflictException extends DomainException {
    public ConflictException(String message) {
        super(message);
    }
}