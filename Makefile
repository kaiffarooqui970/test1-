.PHONY: up down restart logs build ps clean nuke

up:
	docker compose up -d

down:
	docker compose down

restart:
	docker compose restart

logs:
	docker compose logs -f

logs-%:
	docker compose logs -f $*

build:
	docker compose build

build-%:
	docker compose build $*

ps:
	docker compose ps

# Destroy containers + volumes (data loss — be careful)
clean:
	docker compose down -v

# Full wipe including images
nuke:
	docker compose down -v --rmi local
