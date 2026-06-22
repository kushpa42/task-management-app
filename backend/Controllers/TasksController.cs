using Backend.Auth;
using Backend.Data;
using Backend.Dtos;
using Backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Backend.Controllers;

[ApiController]
[Authorize]
[Route("tasks")]
public class TasksController : ControllerBase
{
    private readonly AppDbContext _db;
    public TasksController(AppDbContext db) { _db = db; }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskResponse>>> List(
        [FromQuery] string? status,
        [FromQuery] Priority? priority,
        [FromQuery] string? sort)
    {
        var userId = CurrentUser.Id(User);
        var q = _db.Tasks.AsNoTracking().Where(t => t.UserId == userId && t.DeletedAt == null);

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (status.Equals("open", StringComparison.OrdinalIgnoreCase))
                q = q.Where(t => !t.Completed);
            else if (status.Equals("done", StringComparison.OrdinalIgnoreCase))
                q = q.Where(t => t.Completed);
            else if (!status.Equals("all", StringComparison.OrdinalIgnoreCase))
                return BadRequest(new { error = "status must be one of: open, done, all." });
        }

        if (priority is not null)
            q = q.Where(t => t.Priority == priority);

        q = sort?.ToLowerInvariant() switch
        {
            "duedate" => q.OrderBy(t => t.DueDate == null).ThenBy(t => t.DueDate).ThenByDescending(t => t.CreatedAt),
            null or "" or "createdat" => q.OrderByDescending(t => t.CreatedAt),
            _ => q.OrderByDescending(t => t.CreatedAt),
        };

        var rows = await q.ToListAsync();
        return rows.Select(TaskResponse.From).ToList();
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> Get(Guid id)
    {
        var task = await Find(id);
        return task is null ? NotFound() : TaskResponse.From(task);
    }

    [HttpPost]
    public async Task<ActionResult<TaskResponse>> Create([FromBody] CreateTaskRequest req)
    {
        if (req.DueDate is { } d && d.Year < 1900)
            return BadRequest(new { error = "dueDate is not a valid date." });

        var task = new TaskItem
        {
            UserId = CurrentUser.Id(User),
            Title = req.Title.Trim(),
            Description = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim(),
            DueDate = req.DueDate,
            Priority = req.Priority ?? Priority.Medium,
        };
        _db.Tasks.Add(task);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = task.Id }, TaskResponse.From(task));
    }

    [HttpPatch("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> Update(Guid id, [FromBody] UpdateTaskRequest req)
    {
        var task = await Find(id);
        if (task is null) return NotFound();

        if (req.Title is not null)
        {
            var t = req.Title.Trim();
            if (t.Length == 0) return BadRequest(new { error = "title must not be empty." });
            task.Title = t;
        }
        if (req.ClearDescription) task.Description = null;
        else if (req.Description is not null) task.Description = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim();

        if (req.ClearDueDate) task.DueDate = null;
        else if (req.DueDate is not null)
        {
            if (req.DueDate.Value.Year < 1900)
                return BadRequest(new { error = "dueDate is not a valid date." });
            task.DueDate = req.DueDate;
        }

        if (req.Priority is not null) task.Priority = req.Priority.Value;
        if (req.Completed is not null) task.Completed = req.Completed.Value;

        task.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return TaskResponse.From(task);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var task = await Find(id);
        if (task is null) return NotFound();
        task.DeletedAt = DateTime.UtcNow;
        task.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private Task<TaskItem?> Find(Guid id)
    {
        var userId = CurrentUser.Id(User);
        return _db.Tasks.FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId && t.DeletedAt == null);
    }
}
