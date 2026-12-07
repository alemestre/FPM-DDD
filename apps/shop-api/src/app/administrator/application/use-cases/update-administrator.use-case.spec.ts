import { InMemoryAdministratorRepository, ALEX_ID, SAM_ID, alex, sam } from "./testing";
import { OwnAccountError } from "../../domain/errors/own-account.error";
import { UpdateAdministratorUseCase } from "./update-administrator.use-case";
import { NotFoundException } from "@nestjs/common";

describe("UpdateAdministratorUseCase", () => {
  let repository: InMemoryAdministratorRepository;
  let useCase: UpdateAdministratorUseCase;

  beforeEach(() => {
    repository = new InMemoryAdministratorRepository(alex(), sam());
    useCase = new UpdateAdministratorUseCase(repository);
  });

  it("ne change que les champs présents", async () => {
    const updated = await useCase.execute(ALEX_ID, SAM_ID, { lastName: "Le Gall" });

    expect(updated.firstName).toBe("Sam");
    expect(updated.lastName).toBe("Le Gall");
    expect(updated.email).toBe("sam.lebris@example.fr");
    expect(updated.isActive).toBe(false);
    expect(repository.administrators.get(SAM_ID)?.lastName).toBe("Le Gall");
  });

  it("change l'e-mail et réactive un autre administrateur", async () => {
    const updated = await useCase.execute(ALEX_ID, SAM_ID, { email: "sam@example.fr", isActive: true });

    expect(updated.email).toBe("sam@example.fr");
    expect(updated.isActive).toBe(true);
  });

  it("désactive un autre administrateur", async () => {
    await useCase.execute(SAM_ID, ALEX_ID, { isActive: false });

    expect(repository.administrators.get(ALEX_ID)?.isActive).toBe(false);
  });

  it("refuse qu'un administrateur se désactive lui-même, sans rien enregistrer", async () => {
    const save = jest.spyOn(repository, "save");

    await expect(useCase.execute(ALEX_ID, ALEX_ID, { isActive: false })).rejects.toBeInstanceOf(OwnAccountError);
    expect(save).not.toHaveBeenCalled();
  });

  it("laisse un administrateur modifier son propre nom", async () => {
    const updated = await useCase.execute(ALEX_ID, ALEX_ID, { firstName: "Alexandra", isActive: true });

    expect(updated.firstName).toBe("Alexandra");
  });

  it("lève NotFoundException pour un id inconnu", async () => {
    await expect(useCase.execute(ALEX_ID, "unknown", { firstName: "X" })).rejects.toBeInstanceOf(NotFoundException);
  });
});
