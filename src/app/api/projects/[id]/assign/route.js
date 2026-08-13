import driver from "@/lib/cognodb";

export async function POST(request, { params }) {
  const session = driver.session();

  try {
    const { id } = await params;
    const projectId = String(id || "").trim();

    const body = await request.json();

    const employeeId = String(
      body?.employeeId || ""
    ).trim();

    if (!projectId) {
      return Response.json(
        {
          success: false,
          message: "Project ID is required",
        },
        { status: 400 }
      );
    }

    if (!employeeId) {
      return Response.json(
        {
          success: false,
          message: "Employee ID is required",
        },
        { status: 400 }
      );
    }

    const result = await session.run(
      `
      MATCH (p:Project {id: $projectId})
      MATCH (e:Employee {id: $employeeId})

      MERGE (e)-[:ASSIGNED_TO]->(p)

      RETURN
        e.id AS employeeId,
        e.name AS employeeName,
        p.id AS projectId,
        p.name AS projectName
      `,
      {
        projectId,
        employeeId,
      }
    );

    if (!result.records.length) {
      return Response.json(
        {
          success: false,
          message:
            "Project or employee not found",
        },
        { status: 404 }
      );
    }

    const record = result.records[0];

    return Response.json({
      success: true,
      message:
        "Employee assigned successfully",
      employee: {
        id: String(
          record.get("employeeId") || ""
        ),
        name: String(
          record.get("employeeName") || ""
        ),
      },
      project: {
        id: String(
          record.get("projectId") || ""
        ),
        name: String(
          record.get("projectName") || ""
        ),
      },
    });
  } catch (error) {
    console.error(
      "ASSIGN ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to assign employee",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}

export async function DELETE(
  request,
  { params }
) {
  const session = driver.session();

  try {
    const { id } = await params;
    const projectId = String(
      id || ""
    ).trim();

    const body =
      await request.json();

    const employeeId = String(
      body?.employeeId || ""
    ).trim();

    if (!projectId) {
      return Response.json(
        {
          success: false,
          message:
            "Project ID is required",
        },
        { status: 400 }
      );
    }

    if (!employeeId) {
      return Response.json(
        {
          success: false,
          message:
            "Employee ID is required",
        },
        { status: 400 }
      );
    }

    const result = await session.run(
      `
      MATCH
        (e:Employee {id: $employeeId})
        -[r:ASSIGNED_TO]->
        (p:Project {id: $projectId})

      DELETE r

      RETURN count(r) AS removed
      `,
      {
        projectId,
        employeeId,
      }
    );

    const removed =
      result.records[0]
        ?.get("removed")
        ?.toNumber() || 0;

    if (!removed) {
      return Response.json(
        {
          success: false,
          message:
            "Assignment not found",
        },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message:
        "Employee removed from project",
    });
  } catch (error) {
    console.error(
      "REMOVE ASSIGNMENT ERROR:",
      error
    );

    return Response.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to remove employee",
      },
      { status: 500 }
    );
  } finally {
    await session.close();
  }
}