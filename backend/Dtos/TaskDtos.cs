using System.ComponentModel.DataAnnotations;
using Backend.Models;

namespace Backend.Dtos;

public record CreateTaskRequest(
    [Required, MinLength(1), MaxLength(200)] string Title,
    [MaxLength(2000)] string? Description,
    DateTime? DueDate,
    Priority? Priority);

public record UpdateTaskRequest(
    [MinLength(1), MaxLength(200)] string? Title,
    [MaxLength(2000)] string? Description,
    DateTime? DueDate,
    Priority? Priority,
    bool? Completed)
{
    public bool ClearDueDate { get; init; }
    public bool ClearDescription { get; init; }
}

public record TaskResponse(
    Guid Id,
    string Title,
    string? Description,
    DateTime? DueDate,
    Priority Priority,
    bool Completed,
    DateTime CreatedAt,
    DateTime UpdatedAt)
{
    public static TaskResponse From(TaskItem t) =>
        new(t.Id, t.Title, t.Description, t.DueDate, t.Priority, t.Completed, t.CreatedAt, t.UpdatedAt);
}
