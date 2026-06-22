using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Backend.Dtos;

namespace Backend.Tests;

internal static class TestHelpers
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _counter;

    public static async Task<(string Token, Guid UserId, HttpClient Client)> NewUserAsync(
        ApiFactory factory, string? email = null, string password = "password123!")
    {
        var client = factory.CreateClient();
        email ??= $"user{Interlocked.Increment(ref _counter)}-{Guid.NewGuid():N}@example.test";

        var resp = await client.PostAsJsonAsync("/auth/register", new { email, password });
        resp.EnsureSuccessStatusCode();
        var auth = await resp.Content.ReadFromJsonAsync<AuthResponse>(Json);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth!.Token);
        return (auth.Token, auth.UserId, client);
    }

    public static async Task<TaskResponse> CreateTaskAsync(this HttpClient client, object body)
    {
        var resp = await client.PostAsJsonAsync("/tasks", body);
        resp.EnsureSuccessStatusCode();
        return (await resp.Content.ReadFromJsonAsync<TaskResponse>(Json))!;
    }

    public static Task<TaskResponse?> GetTaskAsync(this HttpClient client, Guid id) =>
        client.GetFromJsonAsync<TaskResponse>($"/tasks/{id}", Json);

    public static Task<TaskResponse[]?> ListTasksAsync(this HttpClient client, string? query = null) =>
        client.GetFromJsonAsync<TaskResponse[]>($"/tasks{(query is null ? "" : "?" + query)}", Json);
}
