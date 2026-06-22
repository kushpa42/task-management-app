using System.Net;
using System.Net.Http.Json;

namespace Backend.Tests;

public class OwnershipTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;
    public OwnershipTests(ApiFactory factory) { _factory = factory; }

    [Fact]
    public async Task UserB_Cannot_Read_UserA_Task()
    {
        var (_, _, a) = await TestHelpers.NewUserAsync(_factory);
        var (_, _, b) = await TestHelpers.NewUserAsync(_factory);

        var created = await a.CreateTaskAsync(new { title = "A's task" });

        var resp = await b.GetAsync($"/tasks/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
    }

    [Fact]
    public async Task UserB_Cannot_Update_UserA_Task()
    {
        var (_, _, a) = await TestHelpers.NewUserAsync(_factory);
        var (_, _, b) = await TestHelpers.NewUserAsync(_factory);

        var created = await a.CreateTaskAsync(new { title = "A's task" });

        var resp = await b.PatchAsJsonAsync($"/tasks/{created.Id}", new { title = "hijacked" });
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);

        var stillMine = await a.GetTaskAsync(created.Id);
        Assert.Equal("A's task", stillMine!.Title);
    }

    [Fact]
    public async Task UserB_Cannot_Delete_UserA_Task()
    {
        var (_, _, a) = await TestHelpers.NewUserAsync(_factory);
        var (_, _, b) = await TestHelpers.NewUserAsync(_factory);

        var created = await a.CreateTaskAsync(new { title = "A's task" });

        var resp = await b.DeleteAsync($"/tasks/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);

        var stillThere = await a.GetAsync($"/tasks/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, stillThere.StatusCode);
    }

    [Fact]
    public async Task List_Returns_Only_Current_Users_Tasks()
    {
        var (_, _, a) = await TestHelpers.NewUserAsync(_factory);
        var (_, _, b) = await TestHelpers.NewUserAsync(_factory);

        await a.CreateTaskAsync(new { title = "A1" });
        await a.CreateTaskAsync(new { title = "A2" });
        await b.CreateTaskAsync(new { title = "B1" });

        var aList = await a.ListTasksAsync();
        var bList = await b.ListTasksAsync();

        Assert.Equal(2, aList!.Length);
        Assert.All(aList, t => Assert.StartsWith("A", t.Title));
        Assert.Single(bList!);
        Assert.Equal("B1", bList![0].Title);
    }

    [Fact]
    public async Task Unauthenticated_Request_Is_Rejected()
    {
        var client = _factory.CreateClient();
        var resp = await client.GetAsync("/tasks");
        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }

    [Fact]
    public async Task Soft_Deleted_Task_Is_Hidden_From_List_And_Get()
    {
        var (_, _, a) = await TestHelpers.NewUserAsync(_factory);
        var task = await a.CreateTaskAsync(new { title = "delete me" });

        var del = await a.DeleteAsync($"/tasks/{task.Id}");
        Assert.Equal(HttpStatusCode.NoContent, del.StatusCode);

        var list = await a.ListTasksAsync();
        Assert.Empty(list!);

        var resp = await a.GetAsync($"/tasks/{task.Id}");
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
    }
}
