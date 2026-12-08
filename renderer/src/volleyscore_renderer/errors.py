class RendererError(Exception):
    """The job cannot go on. The message is shown to the user, so it is in Spanish."""


class JobCancelled(Exception):
    """The user has stopped the job."""
