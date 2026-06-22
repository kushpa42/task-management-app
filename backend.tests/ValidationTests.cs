using System.Net;
using System.Net.Http.Json;

namespace Backend.Tests;

public class ValidationTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;
    public ValidationTests(ApiFactory factory) { _factory = factory; }

    [Fact]
    public async Task Empty_Title_Is_Rejected_On_Create()
    {
        var (_, _, c) = await TestHelpers.NewUserAsync(_factory);
        var resp = await c.PostAsJsonAsync("/tasks", new { title = "" });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Missing_Title_Is_Rejected_On_Create()
    {
        var (_, _, c) = await TestHelpers.NewUserAsync(_factory);
        var resp = await c.PostAsJsonAsync("/tasks", new { description = "no title" });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Too_Long_Title_Is_Rejected_On_Create()
    {
        var (_, _, c) = await TestHelpers.NewUserAsync(_factory);
        var resp = await c.PostAsJsonAsync("/tasks", new { title = new string('x', 201) });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Invalid_Priority_Is_Rejected_On_Create()
    {
        var (_, _, c) = await TestHelpers.NewUserAsync(_factory);
        var resp = await c.PostAsJsonAsync("/tasks", new { title = "ok", priority = "urgent" });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Empty_Title_On_Patch_Is_Rejected()
    {
        var (_, _, c) = await TestHelpers.NewUserAsync(_factory);
        var created = await (await c.PostAsJsonAsync("/tasks", new { title = "ok" }))
            .Content.ReadAsStringAsync();
        var id = System.Text.Json.JsonDocument.Parse(created).RootElement.GetProperty("id").GetString();

        var resp = await c.PatchAsJsonAsync($"/tasks/{id}", new { title = "   " });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Short_Password_Is_Rejected_On_Register()
    {
        var client = _factory.CreateClient();
        var resp = await client.PostAsJsonAsync("/auth/register",
            new { email = "x@example.test", password = "short" });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Invalid_Email_Is_Rejected_On_Register()
    {
        var client = _factory.CreateClient();
        var resp = await client.PostAsJsonAsync("/auth/register",
            new { email = "not-an-email", password = "password123!" });
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Wrong_Password_Returns_Unauthorized()
    {
        var (_, _, _) = await TestHelpers.NewUserAsync(_factory, email: "fixed@example.test", password: "password123!");
        var client = _factory.CreateClient();
        var resp = await client.PostAsJsonAsync("/auth/login",
            new { email = "fixed@example.test", password = "wrong-password" });
        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }
}
