export async function fetchTasksFromApi() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000); // 5 second timeout

  try {
    const response = await fetch(API_BASE_URL, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Status: ${response.status}`);
    }

    const apiTasks = await response.json();
    return apiTasks.map((task) => ({
      id:          task.id,
      title:       task.title,
      description: task.description,
      status:      task.status,
      board:       task.board ?? "Launch Career",
    }));

  } catch (err) {
    clearTimeout(timeout);
    throw err; // Let init() handle the fallback
  }
}